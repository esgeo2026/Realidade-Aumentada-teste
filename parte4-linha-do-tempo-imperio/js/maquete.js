// A linha do tempo em 3D. Medidas em unidades da base: o comprimento total é 1 (de x = -0,5 a x = 0,5).
// O tamanho real (60 cm ou 1,8 m) é só a escala aplicada ao grupo inteiro.
import * as THREE from 'three';
import { PERIODOS, CARTOES, FAIXAS, CONEXOES, CONTORNO_BRASIL, LUGARES } from './conteudo.js';

const CREME = '#f6ecd6', TINTA = '#1c1a2e';
const Z_EIXO = 0.022, Z_CARTAO = -0.042;
const suave = t => t * t * (3 - 2 * t);

// ---------- posição de cada cartão e de cada ano ----------
export const POSICOES = (() => {
  const x = [];
  PERIODOS.forEach((p, k) => {
    const lista = CARTOES.filter(c => c.periodo === k);
    // no Segundo Reinado, sobra um trecho antes do primeiro cartão para as faixas que atravessam 1840
    const de = k === 2 ? 0.165 : p.de + (p.ate - p.de) / lista.length / 2;
    const ate = k === 2 ? 0.47 : p.ate - (p.ate - p.de) / lista.length / 2;
    lista.forEach((c, i) => x.push(de + (ate - de) * i / Math.max(1, lista.length - 1)));
  });
  return x;
})();
export function xDoAno(ano) {
  const P = [];
  CARTOES.forEach((c, i) => { if (c.ano !== 1840 && !P.some(q => q[0] === c.ano)) P.push([c.ano, POSICOES[i]]); });
  P.push([1840, PERIODOS[2].de]); P.sort((a, b) => a[0] - b[0]);
  if (ano <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (ano <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (ano - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
  return P[P.length - 1][1];
}

// ---------- texturas desenhadas ----------
function tela(w, h, desenhar) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenhar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function papel(g, w, h, cor) {
  g.fillStyle = cor; g.fillRect(0, 0, w, h);
  let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < w * h / 160; i++) { g.fillStyle = r() < 0.5 ? 'rgba(90,60,20,.07)' : 'rgba(255,255,255,.14)'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
}
function etiqueta(texto, { cor = '#ffd21f', tinta = TINTA, w = 256, h = 96, fonte = 58, fita = true } = {}) {
  return tela(w, h, g => {
    g.beginPath(); g.moveTo(6, 14);
    for (let x = 6; x <= w - 6; x += 18) g.lineTo(x, 10 + (x % 36 ? 5 : 0));
    g.lineTo(w - 6, h - 12);
    for (let x = w - 6; x >= 6; x -= 18) g.lineTo(x, h - 8 - (x % 36 ? 5 : 0));
    g.closePath(); g.fillStyle = cor; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fbf4e4'; g.stroke();
    if (fita) { g.fillStyle = 'rgba(226,214,180,.85)'; g.fillRect(0, 2, 44, 18); g.fillRect(w - 44, h - 20, 44, 18); }
    g.fillStyle = tinta; g.textAlign = 'center'; g.textBaseline = 'middle';
    let f = fonte; do { g.font = `bold ${f}px system-ui, Arial, sans-serif`; f -= 2; } while (g.measureText(texto).width > w - 24 && f > 12);
    g.fillText(texto, w / 2, h / 2 + 2);
  });
}
export function projetar(lon, lat) { return [(lon + 74.5) / 40.5, (6 - lat) / 40.5]; } // 0 a 1
function mapaTextura() {
  return tela(512, 512, (g, w) => {
    papel(g, w, w, '#fbf4e4');
    g.beginPath(); CONTORNO_BRASIL.forEach(([a, b], i) => { const [u, v] = projetar(a, b); g[i ? 'lineTo' : 'moveTo'](u * w, v * w); }); g.closePath();
    g.fillStyle = '#e9c96a'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#5a4318'; g.stroke();
    g.font = 'bold 25px system-ui, Arial'; g.textBaseline = 'middle';
    for (const l of Object.values(LUGARES)) {
      const [u, v] = projetar(l.lon, l.lat);
      g.fillStyle = '#6b2c91'; g.beginPath(); g.arc(u * w, v * w, 10, 0, 7); g.fill();
      const larg = g.measureText(l.nome).width, esquerda = u > 0.5;
      const tx = esquerda ? u * w - larg - 16 : u * w + 16;
      g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(tx - 5, v * w - 17, larg + 10, 34);
      g.fillStyle = TINTA; g.fillText(l.nome, tx, v * w);
    }
    g.fillStyle = TINTA; g.font = '20px system-ui, Arial'; g.fillText('Mapa esquemático, contorno atual', 12, w - 18);
  });
}

export function criarMaquete(base = 'img/') {
  const grupo = new THREE.Group();
  const carregador = new THREE.TextureLoader();
  const cache = new Map();
  const imagem = caminho => {
    if (!cache.has(caminho)) {
      const info = { textura: null, aspecto: 1, pronto: null };
      info.pronto = new Promise(ok => {
        info.textura = carregador.load(base + caminho, t => { info.aspecto = t.image.width / t.image.height; ok(info); }, undefined, () => ok(info));
      });
      info.textura.colorSpace = THREE.SRGBColorSpace; info.textura.anisotropy = 4;
      cache.set(caminho, info);
    }
    return cache.get(caminho);
  };
  const liso = (op = {}) => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, op));
  const placa = (w, h, material) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  const deitar = m => { m.rotation.x = -Math.PI / 2; return m; };

  // ---------- base de papel, um trecho por período ----------
  const trechos = PERIODOS.map((p, k) => {
    const larg = p.ate - p.de, g = new THREE.Group(); g.position.x = p.de; grupo.add(g);
    const textura = tela(Math.round(larg * 1600), 520, (c, w, h) => {
      papel(c, w, h, CREME);
      c.fillStyle = p.cor; c.fillRect(0, 0, w, 46);                      // borda do fundo
      c.fillRect(0, (Z_EIXO + 0.15) / 0.315 * h - 24, w, 48);            // fita do eixo
      c.fillStyle = k === 1 ? TINTA : '#fff'; c.font = 'bold 30px system-ui, Arial'; c.textBaseline = 'middle';
      c.fillText(`${p.nome}, ${p.anos}`, 14, 24);
      c.fillStyle = 'rgba(60,40,10,.25)'; c.fillRect(w - 3, 0, 3, h);
    });
    const m = deitar(placa(larg, 0.315, liso({ map: textura }))); m.position.set(larg / 2, 0, 0.0075); g.add(m);
    const rolo = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.315, 16), liso({ color: '#e8d9b8' }));
    rolo.rotation.x = Math.PI / 2; rolo.position.set(0, 0.011, 0.0075); grupo.add(rolo);
    g.visible = false; rolo.visible = false;
    return { g, rolo, p, atual: 0, alvo: 0 };
  });
  const bordaRevelada = () => trechos.reduce((m, t) => t.atual > 0 ? Math.max(m, t.p.de + (t.p.ate - t.p.de) * t.atual) : m, -0.5);

  // ---------- cenas de abertura de cada período ----------
  const aberturas = PERIODOS.map((p, k) => {
    const g = new THREE.Group(); grupo.add(g); g.visible = false;
    const n = p.cena.length, vao = (p.ate - p.de) / n;
    p.cena.forEach((nome, i) => {
      const dono = new THREE.Group(); dono.position.set(p.de + vao * (i + 0.5), 0.001, -0.108 - (i % 2) * 0.02); g.add(dono);
      const poe = (textura, aspecto) => {
        let h = 0.085, w = h * aspecto; if (w > vao * 1.05) { w = vao * 1.05; h = w / aspecto; }
        const m = placa(w, h, liso({ map: textura, alphaTest: 0.5, transparent: true })); m.position.y = h / 2; dono.add(m);
      };
      if (nome === 'mapa') poe(mapaTextura(), 1);
      else { const info = imagem(`pecas/${nome}.webp`); info.pronto.then(() => poe(info.textura, info.aspecto)); }
    });
    return { g, subida: 0 };
  });

  // ---------- marcadores compactos e abas fechadas ----------
  const texFechada = etiqueta('?', { cor: '#d9ccac', w: 128, h: 96, fonte: 64, fita: false });
  const marcadores = CARTOES.map((c, i) => {
    const g = new THREE.Group(); g.position.set(POSICOES[i], 0.001, Z_EIXO); grupo.add(g);
    const pino = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.03, 8), liso({ color: TINTA })); pino.position.y = 0.015;
    const ano = placa(0.043, 0.0205, liso({ map: etiqueta(c.data, { w: 200, h: 96, fonte: 62, fita: false, cor: '#fbf4e4' }), transparent: true })); ano.position.y = 0.038 + (i % 2) * 0.017;
    pino.scale.y = (0.03 + (i % 2) * 0.017) / 0.03; pino.position.y = (0.03 + (i % 2) * 0.017) / 2;
    const aba = new THREE.Group();
    const dobra = placa(0.034, 0.027, liso({ map: texFechada, transparent: true })); dobra.rotation.x = -1.15; dobra.position.y = 0.012; aba.add(dobra);
    const alvo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.045), liso({ visible: false })); alvo.position.y = 0.035; alvo.userData.cartao = c.id;
    const anel = deitar(new THREE.Mesh(new THREE.RingGeometry(0.016, 0.024, 28), liso({ color: '#e0245e' }))); anel.position.y = 0.002;
    g.add(pino, ano, aba, alvo, anel);
    g.visible = false;
    return { g, pino, ano, aba, anel, alvo };
  });

  // ---------- faixas de revoltas e guerras ----------
  const faixas = FAIXAS.map(f => {
    const x0 = xDoAno(f.de), x1 = Math.max(xDoAno(f.ate), x0 + 0.012), z = 0.068 + f.fila * 0.0235;
    const barra = new THREE.Mesh(new THREE.BoxGeometry(1, 0.0035, 0.0075), liso({ color: f.cor }));
    const pontas = [x0, x1].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.008, 0.015), liso({ color: f.cor })); m.position.set(x, 0.004, z); return m; });
    const nome = deitar(placa(0.118, 0.0145, liso({ map: etiqueta(f.nome, { w: 520, h: 64, fonte: 40, cor: '#fffaf0', fita: false }), transparent: true })));
    nome.position.set(x0 + 0.059, 0.0025, z + 0.0115);
    grupo.add(barra, nome, ...pontas);
    return { f, x0, x1, z, barra, nome, pontas, visivel: false };
  });

  // ---------- cartão ativo (colagem que se ergue) ----------
  const ativo = new THREE.Group(); grupo.add(ativo);
  let atual = null, ergue = 1, cola = 1, dataMesh = null, superficieDetalhe = null, medidas = { w: 0.2, h: 0.2 };
  function limparAtivo() {
    for (const o of [...ativo.children]) {
      ativo.remove(o);
      o.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.userData.proprio) m.material.map?.dispose(); m.material.dispose(); } });
    }
    superficieDetalhe = null; dataMesh = null;
  }
  async function mostrarCartao(c, animar = true) {
    atual = c.id; limparAtivo();
    const infos = [imagem(`cenas/${c.cena}.webp`), c.cenaExtra ? imagem(`cenas/${c.cenaExtra}.webp`) : null].filter(Boolean);
    const peca = c.peca && !c.semDestaque ? imagem(`pecas/${c.peca}.webp`) : null;
    await Promise.all([...infos, peca].filter(Boolean).map(i => i.pronto));
    if (atual !== c.id) return;
    limparAtivo();
    const dobradica = new THREE.Group(); ativo.add(dobradica);
    const maxW = c.cenaExtra ? 0.172 : 0.25;
    const tamanhos = infos.map(i => { let h = 0.205, w = h * i.aspecto; if (w > maxW) { w = maxW; h = w / i.aspecto; } return { w, h }; });
    const total = tamanhos.reduce((s, t) => s + t.w + 0.016, 0) - 0.006;
    let x = -total / 2;
    infos.forEach((info, k) => {
      const { w, h } = tamanhos[k], q = new THREE.Group(); q.position.set(x + w / 2 + 0.005, 0.012, -k * 0.006); dobradica.add(q);
      const borda = placa(w + 0.012, h + 0.012, liso({ color: '#fbf4e4' })); borda.position.y = h / 2; q.add(borda);
      const frente = placa(w, h, new THREE.MeshBasicMaterial({ map: info.textura })); frente.position.set(0, h / 2, 0.0012); q.add(frente);
      // o verso também tem conteúdo, para quem anda em volta
      const verso = placa(w, h, new THREE.MeshBasicMaterial({ map: etiqueta(`${c.data} · ${c.titulo}`, { w: 600, h: Math.max(120, Math.round(600 * h / w)), fonte: 46, cor: PERIODOS[c.periodo].cor, tinta: c.periodo === 1 ? TINTA : '#fff', fita: false }) }));
      verso.userData.proprio = true; verso.rotation.y = Math.PI; verso.position.set(0, h / 2, -0.0012); q.add(verso);
      if (k === 0) { superficieDetalhe = frente; medidas = { w, h }; }
      x += w + 0.016;
    });
    const alto = Math.max(...tamanhos.map(t => t.h));
    if (peca) {
      let h = 0.082, w = h * peca.aspecto; if (w > 0.13) { w = 0.13; h = w / peca.aspecto; }
      const p = placa(w, h, liso({ map: peca.textura, alphaTest: 0.5, transparent: true }));
      const lado = c.detalhe.u > 0.5 ? -1 : 1; // do lado oposto ao detalhe, para não encobrir
      p.position.set(lado * (total / 2 - w * 0.15), h / 2 + 0.002, 0.036); dobradica.add(p);
    }
    dataMesh = placa(0.1, 0.0375, new THREE.MeshBasicMaterial({ map: etiqueta(c.data), transparent: true, side: THREE.DoubleSide }));
    dataMesh.userData.proprio = true; dataMesh.position.set(-total / 2 + 0.035, alto + 0.028, 0.012); dataMesh.rotation.z = 0.07; dobradica.add(dataMesh);
    const i = CARTOES.findIndex(q => q.id === c.id);
    ativo.position.set(Math.max(-0.5 + total / 2, Math.min(0.5 - total / 2, POSICOES[i])), 0.002, Z_CARTAO);
    ativo.userData = { alto, largura: total };
    ergue = animar ? 0 : 1; cola = animar ? 0 : 1;
    dobradica.rotation.x = animar ? -Math.PI / 2 : 0;
    if (dataMesh) dataMesh.visible = !animar;
  }

  // ---------- vista completa: miniaturas e conexões ----------
  const completa = new THREE.Group(); completa.visible = false; grupo.add(completa);
  let completaPronta = false;
  function montarCompleta() {
    if (completaPronta) return; completaPronta = true;
    CARTOES.forEach((c, i) => {
      const info = imagem(`cenas/${c.cena}.webp`);
      info.pronto.then(() => {
        let w = 0.043, h = w / info.aspecto; if (h > 0.056) { h = 0.056; w = h * info.aspecto; }
        const q = placa(w, h, liso({ map: info.textura })); q.position.set(POSICOES[i], 0.082 + (i % 2) * 0.062 + h / 2, Z_CARTAO + (i % 2) * -0.01); completa.add(q);
        const pe = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.082 + (i % 2) * 0.062, 6), liso({ color: '#8a7a5a' })); pe.position.set(POSICOES[i], (0.082 + (i % 2) * 0.062) / 2, q.position.z - 0.001); completa.add(pe);
      });
    });
    CONEXOES.forEach((k, n) => {
      const a = POSICOES[CARTOES.findIndex(c => c.id === k.de)], b = POSICOES[CARTOES.findIndex(c => c.id === k.para)];
      const alto = 0.1 + Math.abs(b - a) * 0.3 + (n % 4) * 0.03;
      const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a, 0.012, 0.05), new THREE.Vector3((a + b) / 2, alto, 0.085), new THREE.Vector3(b, 0.012, 0.05));
      const cor = PERIODOS[CARTOES.find(c => c.id === k.para).periodo].cor;
      completa.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 40, 0.0022, 6), liso({ color: cor })));
      const num = placa(0.027, 0.027, liso({ map: etiqueta(String(n + 1), { w: 96, h: 96, fonte: 66, cor: '#ffd21f', fita: false }), transparent: true, depthTest: false }));
      num.position.copy(curva.getPoint(0.4 + (n % 3) * 0.1)); num.position.y += 0.012; num.renderOrder = 5; completa.add(num);
    });
  }

  // ---------- prévia transparente ----------
  const previa = new THREE.Group(); previa.visible = false;
  {
    const folha = deitar(placa(1, 0.315, liso({ map: tela(1024, 320, (g, w, h) => papel(g, w, h, CREME)), transparent: true, opacity: 0.55, depthWrite: false })));
    folha.position.z = 0.0075; previa.add(folha);
    const contorno = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 0.315)), new THREE.LineBasicMaterial({ color: '#ffd21f' }));
    contorno.rotation.x = -Math.PI / 2; contorno.position.set(0, 0.002, 0.0075); previa.add(contorno);
    const forma = new THREE.Shape();
    [[-0.3, 0.025], [0.2, 0.025], [0.2, 0.07], [0.34, 0], [0.2, -0.07], [0.2, -0.025], [-0.3, -0.025]].forEach(([a, b], i) => forma[i ? 'lineTo' : 'moveTo'](a, b));
    const seta = deitar(new THREE.Mesh(new THREE.ShapeGeometry(forma), liso({ color: '#e0245e', transparent: true, opacity: 0.85, depthWrite: false }))); seta.position.y = 0.004; previa.add(seta);
    const txt = deitar(placa(0.42, 0.052, liso({ map: etiqueta('1822  →  1889  cresce para lá', { w: 720, h: 90, fonte: 46, fita: false }), transparent: true }))); txt.position.set(0, 0.005, 0.11); previa.add(txt);
  }

  const conteudo = new THREE.Group();
  conteudo.add(...grupo.children);
  grupo.add(conteudo, previa);

  // ---------- atualização a partir do progresso ----------
  function aplicar({ liberados, concluidos, foco, aberturasAbertas, periodoAberto, mostrarAtivo, vistaCompleta }) {
    trechos.forEach((t, k) => { t.alvo = k <= periodoAberto ? 1 : 0; if (!t.alvo) t.atual = 0; });
    aberturas.forEach((a, k) => { a.mostrar = k <= periodoAberto; a.destaque = k === periodoAberto && !mostrarAtivo && !vistaCompleta; if (!a.mostrar) a.subida = 0; });
    marcadores.forEach((m, i) => {
      const id = CARTOES[i].id, solto = i < liberados;
      m.estado = CARTOES[i].periodo <= periodoAberto ? (solto ? 'liberado' : 'fechado') : 'oculto';
      m.ano.visible = m.pino.visible = solto; m.aba.visible = !solto;
      m.anel.visible = id === foco && mostrarAtivo && !vistaCompleta;
      m.pino.material.color.set(concluidos.includes(id) ? '#17783f' : TINTA);
    });
    faixas.forEach(q => { const i = CARTOES.findIndex(c => c.id === q.f.cartao); q.visivel = i < liberados && CARTOES[i].periodo <= periodoAberto; });
    ativo.visible = mostrarAtivo && !vistaCompleta;
    completa.visible = vistaCompleta; if (vistaCompleta) montarCompleta();
    void aberturasAbertas;
  }

  function animar(dt, instantaneo) {
    // desenrola um trecho de cada vez, da esquerda para a direita
    let anteriorCompleto = true;
    for (const t of trechos) {
      if (t.alvo && anteriorCompleto) t.atual = instantaneo ? 1 : Math.min(1, t.atual + dt / 1.6);
      anteriorCompleto = t.atual >= 1;
      const e = suave(t.atual);
      t.g.visible = t.atual > 0; t.g.scale.x = Math.max(0.001, e);
      t.rolo.visible = t.atual > 0 && t.atual < 1;
      t.rolo.position.x = t.p.de + (t.p.ate - t.p.de) * e;
    }
    const borda = bordaRevelada();
    const edge = x => x <= borda + 1e-4;
    marcadores.forEach((m, i) => { m.g.visible = m.estado !== 'oculto' && edge(POSICOES[i]); if (m.anel.visible) m.anel.scale.setScalar(1 + 0.15 * Math.sin(performance.now() / 220)); });
    aberturas.forEach(a => {
      a.g.visible = !!a.mostrar;
      if (!a.mostrar) return;
      a.subida = instantaneo ? 1 : Math.min(1, a.subida + dt / 2.2);
      const s = suave(Math.max(0, a.subida - 0.35) / 0.65);
      a.g.children.forEach(d => { d.rotation.x = -Math.PI / 2 * (1 - s); d.scale.setScalar(a.destaque ? 1.25 : 0.82); d.visible = a.subida > 0.34; });
    });
    for (const q of faixas) {
      // a faixa cresce até onde o papel já foi desenrolado
      const fim = Math.min(q.x1, borda), ok = q.visivel && fim > q.x0 + 0.002;
      q.barra.visible = q.nome.visible = q.pontas[0].visible = ok;
      q.pontas[1].visible = ok && fim >= q.x1 - 1e-4;
      if (ok) { q.barra.scale.x = fim - q.x0; q.barra.position.set((q.x0 + fim) / 2, 0.003, q.z); }
      q.fimAtual = ok ? fim : null;
    }
    if (ativo.children.length && ativo.visible) {
      ergue = instantaneo ? 1 : Math.min(1, ergue + dt / 0.9);
      ativo.children[0].rotation.x = -Math.PI / 2 * (1 - suave(ergue));
      if (ergue >= 1 && cola < 1) cola = Math.min(1, cola + dt / 0.35);
      if (instantaneo) cola = 1;
      if (dataMesh) { dataMesh.visible = ergue >= 1; dataMesh.scale.setScalar(1 + (1 - suave(cola)) * 0.9); }
    }
  }

  // ponto do detalhe (u, v) sobre a colagem, em coordenadas do mundo
  function pontoDetalhe(c, alvo) {
    if (!superficieDetalhe || !ativo.visible || atual !== c.id || ergue < 1) return null;
    return superficieDetalhe.localToWorld(alvo.set((c.detalhe.u - 0.5) * medidas.w, (0.5 - c.detalhe.v) * medidas.h, 0.004));
  }

  return {
    grupo, conteudo, previa, aplicar, animar, mostrarCartao, pontoDetalhe, ativo, marcadores, faixas, trechos, borda: bordaRevelada,
    reiniciar() { trechos.forEach(t => { t.atual = 0; t.alvo = 0; }); aberturas.forEach(a => { a.subida = 0; }); atual = null; limparAtivo(); },
    cartaoAtual: () => atual,
  };
}
