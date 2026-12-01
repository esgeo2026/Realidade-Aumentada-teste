// A maquete contínua. Base de largura 1 (x de -0,5 a 0,5) e fundo 0,66 (z de -0,33 a 0,33).
// O tamanho real (60 cm ou 1,8 m) é só a escala do grupo inteiro.
import * as THREE from 'three';
import { ETAPAS, POPULACAO } from './conteudo.js';
import { tela, spray, concreto, estencil, placa, fachada, sorteador, TINTA, desenharBarras, desenharRegioes, desenharCorte } from './arte.js';

const L = 1, P = 0.66;
const lerp = (a, b, t) => a + (b - a) * t, limitar = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = t => t * t * (3 - 2 * t);
const salto = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
const rumo = (a, b) => Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
function dist(x, z, linha) {
  let m = 9;
  for (let i = 1; i < linha.length; i++) {
    const [ax, az] = linha[i - 1], [bx, bz] = linha[i], dx = bx - ax, dz = bz - az;
    const t = limitar(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return m;
}
function naLinha(linha, t, alvo = new THREE.Vector3(), y = 0) {
  const d = [0]; for (let i = 1; i < linha.length; i++) d.push(d[i - 1] + Math.hypot(linha[i][0] - linha[i - 1][0], linha[i][1] - linha[i - 1][1]));
  const s = limitar(t) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < s) i++;
  const f = (s - d[i - 1]) / ((d[i] - d[i - 1]) || 1);
  alvo.set(lerp(linha[i - 1][0], linha[i][0], f), y, lerp(linha[i - 1][1], linha[i][1], f));
  alvo.rumo = rumo(linha[i - 1], linha[i]);
  return alvo;
}

// ---------- geografia do cenário ----------
const RIO = [[-0.5, -0.15], [-0.28, -0.085], [-0.06, -0.105], [0.12, -0.072], [0.3, -0.025], [0.5, -0.035]];
const LIMITE = [[0.055, -0.33], [0.04, -0.16], [0.062, 0.0], [0.05, 0.16], [0.062, 0.33]];
const LIMITE_MEDIA = [[0.2, -0.33], [0.205, -0.125], [0.34, -0.11], [0.5, -0.12]];
const ESTRADA = [[-0.5, 0.135], [-0.22, 0.085], [0.05, 0.092], [0.27, 0.105], [0.5, 0.15]];
const RODOVIA = [[0.27, 0.105], [0.315, -0.02], [0.37, -0.21], [0.5, -0.27]];
const A = [-0.215, 0.07], B = [0.265, 0.11], MEDIA = [0.375, -0.22];
const FABRICAS = [[-0.34, 0.2], [-0.4, 0.03]];

const texturas = new Map();
function textura(canvas) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function deCache(chave, fazer) { if (!texturas.has(chave)) texturas.set(chave, textura(fazer())); return texturas.get(chave); }
const liso = (op = {}) => new THREE.MeshBasicMaterial(Object.assign({ side: THREE.DoubleSide }, op));
const tintaMat = new THREE.MeshBasicMaterial({ color: TINTA, side: THREE.BackSide });

function bloco(w, h, d, cor, contorno = true) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const tons = [0.86, 0.72, 1.06, 0.6, 1, 0.9];
  const m = new THREE.Mesh(geo, tons.map(k => new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(k) })));
  m.position.y = h / 2;
  if (contorno) { const o = new THREE.Mesh(geo, tintaMat); o.scale.set(1 + 0.0024 / w, 1 + 0.0024 / h, 1 + 0.0024 / d); m.add(o); }
  return m;
}
const grupo = (pai, ...filhos) => { const g = new THREE.Group(); if (filhos.length) g.add(...filhos); pai?.add(g); return g; };
function fita(linha, largura, cor, y, { opacidade = 1, passo = 0 } = {}) {
  const g = new THREE.Group(), mat = liso({ color: cor, transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade >= 1 });
  const poe = (a, b) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Math.hypot(b[0] - a[0], b[1] - a[1]) + largura * 0.5, largura), mat);
    m.rotation.set(-Math.PI / 2, 0, -rumo(a, b)); m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); g.add(m);
  };
  if (!passo) for (let i = 1; i < linha.length; i++) poe(linha[i - 1], linha[i]);
  else {
    let total = 0; for (let i = 1; i < linha.length; i++) total += Math.hypot(linha[i][0] - linha[i - 1][0], linha[i][1] - linha[i - 1][1]);
    const v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let s = 0; s < total; s += passo) { naLinha(linha, s / total, v); naLinha(linha, Math.min(1, (s + passo * 0.6) / total), w); poe([v.x, v.z], [w.x, w.z]); }
  }
  return g;
}
function cartaz(texto, largura, op = {}) {
  const c = placa(texto, { w: 420, h: 96, t: 44, ...op });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largura, largura * 96 / 420), liso({ map: textura(c), transparent: true }));
  return m;
}

// ---------- casas e prédios em instâncias (poucos desenhos para o celular) ----------
function geometriaPredio() {
  const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
  const uv = g.attributes.uv;
  for (let i = 8; i < 16; i++) uv.setY(i, 0.84 + uv.getY(i) * 0.14); // faces de cima e de baixo usam a faixa lisa
  return g;
}
const PALETAS = [['#f4e9d0', '#ff2e88'], ['#bfe9ff', '#ff7a1a'], ['#ffe27a', '#7b2ff7'], ['#d9ffb0', '#00a6c8'], ['#ffc2dd', '#2f6bff'], ['#e8e2ff', '#00b86b']];
const PRECARIAS = [['#b5603a', '#8ee000'], ['#a5553a', '#00d0d9'], ['#c06c44', '#ff2e88']];
function loteDePredios(pai, itens, paletas, precaria = false) {
  const geo = geometriaPredio();
  const malhas = paletas.map((p, v) => {
    const meus = itens.filter(it => it.v % paletas.length === v);
    const mat = new THREE.MeshBasicMaterial({ map: deCache(`f${precaria}${v}`, () => fachada(p[0], p[1], 40 + v * 17, precaria)) });
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, meus.length)); m.frustumCulled = false; pai.add(m);
    return { m, meus };
  });
  const contorno = new THREE.InstancedMesh(geo, tintaMat, Math.max(1, itens.length)); contorno.frustumCulled = false; pai.add(contorno);
  const o = new THREE.Object3D();
  return function atualizar(fator, alturaDe = it => it.h) {
    let k = 0;
    for (const { m, meus } of malhas) {
      m.count = meus.length;
      meus.forEach((it, i) => {
        const f = fator(it), h = Math.max(0.0001, alturaDe(it) * f);
        o.position.set(it.x, 0.001, it.z); o.rotation.y = it.giro || 0; o.scale.set(f > 0.01 ? it.w : 0, h, f > 0.01 ? it.d : 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
        o.position.y = 0; o.scale.set(f > 0.01 ? it.w + 0.0026 : 0, h + 0.0023, f > 0.01 ? it.d + 0.0026 : 0); o.updateMatrix(); contorno.setMatrixAt(k++, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    contorno.count = k; contorno.instanceMatrix.needsUpdate = true;
  };
}

function pessoa(roupa, pele, { altura = 0.034, cadeira = false, bengala = false, cabelo = '#1d1412' } = {}) {
  const g = new THREE.Group(), h = altura;
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.16, h * 0.24, h * 0.55, 10), liso({ color: roupa })); corpo.position.y = h * 0.34;
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(h * 0.2, 14, 10), liso({ color: pele })); cabeca.position.y = h * 0.78;
  const topo = new THREE.Mesh(new THREE.SphereGeometry(h * 0.21, 12, 8, 0, 7, 0, 1.3), liso({ color: cabelo })); topo.position.y = h * 0.8;
  const borda = new THREE.Mesh(corpo.geometry, tintaMat); borda.scale.setScalar(1.18); corpo.add(borda);
  g.add(corpo, cabeca, topo);
  if (cadeira) for (const x of [-h * 0.26, h * 0.26]) { const r = new THREE.Mesh(new THREE.TorusGeometry(h * 0.25, h * 0.045, 8, 18), liso({ color: TINTA })); r.rotation.y = Math.PI / 2; r.position.set(x, h * 0.25, 0); g.add(r); }
  if (bengala) { const b = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.035, h * 0.035, h * 0.55, 6), liso({ color: '#7a4a1e' })); b.position.set(h * 0.32, h * 0.27, 0); b.rotation.z = 0.18; g.add(b); }
  return g;
}
function onibus(cor) {
  const g = new THREE.Group(), c = bloco(0.044, 0.019, 0.019, cor);
  const j = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.006), liso({ color: '#d8f6ff' })); j.position.set(0, 0.003, 0.0098);
  const j2 = j.clone(); j2.position.z = -0.0098; c.add(j, j2); c.position.y += 0.004; g.add(c);
  return g;
}
function fabrica() {
  const g = new THREE.Group(); g.add(bloco(0.065, 0.026, 0.048, '#ff7a1a'));
  for (let i = 0; i < 3; i++) { const dente = new THREE.Mesh(new THREE.CylinderGeometry(0.0001, 0.015, 0.016, 4), liso({ color: '#7b2ff7' })); dente.position.set(-0.02 + i * 0.021, 0.033, 0); g.add(dente); }
  const chamine = bloco(0.011, 0.062, 0.011, '#e8e2d4'); chamine.position.set(0.026, 0.031, -0.014); g.add(chamine);
  const fumaca = [];
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), liso({ color: '#f2eee8', transparent: true, opacity: 0.8, depthWrite: false })); g.add(f); fumaca.push(f); }
  g.userData.fumegar = t => fumaca.forEach((f, i) => { const q = (t * 0.4 + i / 4) % 1; f.position.set(0.026 + q * 0.03, 0.066 + q * 0.055, -0.014); f.scale.setScalar(0.6 + q * 1.4); f.material.opacity = 0.75 * (1 - q); });
  return g;
}
function seta(pontos3, cor, raio = 0.0035) {
  const curva = new THREE.CatmullRomCurve3(pontos3), g = new THREE.Group(), mat = liso({ color: cor });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 60, raio, 8), mat));
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(raio * 3, raio * 7, 10), mat); ponta.position.copy(curva.getPoint(1));
  ponta.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangent(1)); g.add(ponta);
  g.userData.curva = curva;
  return g;
}
const bolas = (pai, n, cor, raio) => Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(raio, 10, 8), liso({ color: cor })); pai.add(m); return m; });
function placaChao(canvas, y = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, P), liso({ map: textura(canvas) })); m.rotation.x = -Math.PI / 2; m.position.y = y; return m; }
function lajeBase() {
  const lado = deCache('laje', () => tela(1024, 64, (g, w, h) => { concreto(g, w, h, '#3a353f', 4); [['#ff2e88', 90], ['#ffd400', 330], ['#00d0d9', 610], ['#8ee000', 870]].forEach(([c, x]) => spray(g, x, 34, 54, c, 0.85)); estencil(g, 'URBANIZAÇÃO · CENÁRIO DIDÁTICO FICTÍCIO', w / 2, 33, 30, '#fff', TINTA, 'center'); }));
  const mats = [0, 1, 2, 3, 4, 5].map(i => new THREE.MeshBasicMaterial(i === 4 || i === 5 ? { map: lado } : { color: '#2b2630' }));
  const m = new THREE.Mesh(new THREE.BoxGeometry(L + 0.012, 0.034, P + 0.012), mats); m.position.y = -0.019; return m;
}

// =====================================================================
export function criarMaquete(quadros) {
  const raiz = new THREE.Group(), conteudo = grupo(raiz);
  conteudo.add(lajeBase());
  const regiao = grupo(conteudo), bairro = grupo(conteudo);
  const sorte = sorteador(101), entre = (a, b) => a + sorte() * (b - a);

  // ================= REGIÃO (rede de cidades) =================
  const predios = [];
  for (let x = -0.47; x < 0.47; x += 0.0262) for (let z = -0.3; z < 0.3; z += 0.0262) {
    const px = x + entre(-0.004, 0.004), pz = z + entre(-0.004, 0.004);
    if (dist(px, pz, RIO) < 0.034 || dist(px, pz, ESTRADA) < 0.019 || dist(px, pz, RODOVIA) < 0.019 || dist(px, pz, LIMITE) < 0.008) continue;
    if (FABRICAS.some(f => Math.hypot(px - f[0], pz - f[1]) < 0.05) || Math.hypot(px - MEDIA[0], pz - MEDIA[1]) < 0.1) continue;
    const rioZ = (() => { for (let i = 1; i < RIO.length; i++) if (px <= RIO[i][0]) return lerp(RIO[i - 1][1], RIO[i][1], (px - RIO[i - 1][0]) / (RIO[i][0] - RIO[i - 1][0])); return -0.035; })();
    if (pz < rioZ) continue; // a cidade fica de um lado do rio
    const oeste = px < 0.055;
    const dA = Math.hypot(px - A[0], (pz - A[1]) * 1.2), dB = Math.hypot(px - B[0], (pz - B[1]) * 1.2);
    let s = null;
    if (oeste) { s = dA < 0.046 ? 0 : dA < 0.077 ? 1 : dA < 0.108 ? 2 : dA < 0.142 ? 3 : null; if (s === null && px > -0.11 && Math.abs(pz - 0.095) < 0.07) s = 4; }
    else { s = dB < 0.05 ? 3 : dB < 0.095 ? 4 : null; if (s === null && px < 0.22 && Math.abs(pz - 0.1) < 0.07) s = 4; }
    if (s === null && Math.min(dA, dB) < 0.235 && sorte() < 0.3) s = 5;
    if (s === null) continue;
    const centro = s <= 1;
    const lado = s === 5 ? 0.014 : 0.019;
    predios.push({ x: px, z: pz, s, atraso: sorte() * 0.75, v: Math.floor(sorte() * (s === 5 ? 3 : 6)), w: lado, d: lado,
      h: centro ? entre(0.017, 0.026) : s === 5 ? entre(0.008, 0.012) : entre(0.012, 0.021), cresce: centro ? entre(0.1, 0.55) : 0 });
  }
  const cidadeMedia = [];
  for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
    const px = MEDIA[0] + i * 0.03, pz = MEDIA[1] + k * 0.027;
    if (dist(px, pz, RODOVIA) < 0.02 || pz > -0.135 || (i > 0 && k < 0)) continue;
    cidadeMedia.push({ x: px, z: pz, w: 0.019, d: 0.019, h: entre(0.012, 0.024), v: Math.floor(sorte() * 6), atraso: sorte() * 0.6 });
  }
  const normais = predios.filter(p => p.s < 5), distantes = predios.filter(p => p.s === 5);

  const chaoCanvas = tela(1024, 676), gc = chaoCanvas.getContext('2d');
  const px = (x, z) => [(x + 0.5) * 1024, (z + 0.33) / 0.66 * 676];
  const base = tela(1024, 676, g => {
    concreto(g, 1024, 676, '#a8c66c', 8);
    const r = sorteador(55);
    for (let i = 0; i < 130; i++) spray(g, r() * 1024, r() * 676, 18 + r() * 52, ['#7fb04a', '#cfe08a', '#6c9c52', '#d9b86a'][i % 4], 0.33);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [linha, larg, cor] of [[RIO, 58, '#6d8f6a'], [ESTRADA, 30, TINTA], [RODOVIA, 26, TINTA], [ESTRADA, 22, '#8d8894'], [RODOVIA, 18, '#8d8894']]) { g.strokeStyle = cor; g.lineWidth = larg; g.beginPath(); linha.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(...p))); g.stroke(); }
    g.setLineDash([16, 18]); g.strokeStyle = '#ffd400'; g.lineWidth = 3; for (const linha of [ESTRADA, RODOVIA]) { g.beginPath(); linha.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(...p))); g.stroke(); } g.setLineDash([]);
  });
  const chao = placaChao(chaoCanvas); regiao.add(chao);
  let chaoDesenhado = '';
  function pintarChao(nivel, mancha) {
    const chave = nivel.toFixed(1) + mancha;
    if (chave === chaoDesenhado) return;
    chaoDesenhado = chave;
    gc.drawImage(base, 0, 0);
    // a mancha de spray mostra a expansão: cada cor é uma etapa em que a área foi ocupada
    for (let etapa = 0; etapa <= 5; etapa++) for (const p of predios) {
      if (p.s !== etapa) continue;
      const f = fatorDe(p, nivel); if (f <= 0.01) continue;
      const [x, y] = px(p.x, p.z);
      spray(gc, x, y, (p.s === 5 ? 30 : 42) * Math.min(1, f), mancha ? '#ff2e88' : ETAPAS[p.s].cor, mancha ? 0.95 : 0.92);
    }
    if (nivel > 0.5) { const [x, y] = px(-0.25, 0.265); estencil(gc, 'MUNICÍPIO IPÊ', x, y, 30, '#fff', TINTA, 'center'); }
    if (nivel > 2.4) { const [x, y] = px(0.27, 0.265); estencil(gc, 'MUNICÍPIO AROEIRA', x, y, 30, '#fff', TINTA, 'center'); }
    chao.material.map.needsUpdate = true;
  }
  const fatorDe = (p, nivel) => p.s === 0 ? 1 : salto(limitar((nivel - (p.s - 1) - p.atraso) / 0.25));
  const attNormais = loteDePredios(regiao, normais, PALETAS), attDistantes = loteDePredios(regiao, distantes, PRECARIAS, true), attMedia = loteDePredios(regiao, cidadeMedia, PALETAS);

  // referências fixas: rio e limites municipais
  regiao.add(fita(RIO, 0.04, '#1f9ad6', 0.004), fita(RIO, 0.012, '#8fe0ff', 0.0046, { passo: 0.05 }));
  const limites = grupo(regiao, fita(LIMITE, 0.0105, TINTA, 0.0058, { passo: 0.032 }), fita(LIMITE, 0.0055, '#ffd400', 0.0064, { passo: 0.032 }));
  const limiteMedia = grupo(regiao, fita(LIMITE_MEDIA, 0.009, TINTA, 0.0058, { passo: 0.03 }), fita(LIMITE_MEDIA, 0.0045, '#ffd400', 0.0064, { passo: 0.03 }));
  const nomeRio = cartaz('RIO DAS GARÇAS', 0.09, { fundo: '#8fe0ff' }); nomeRio.rotation.x = -Math.PI / 2; nomeRio.position.set(-0.36, 0.009, -0.14); regiao.add(nomeRio);

  // lavouras: somem onde a cidade chega
  const lavouras = [];
  const texLavoura = k => deCache('lav' + k, () => tela(96, 96, g => { const c = [['#d9a93c', '#8a6a20'], ['#78b83c', '#3f7a24'], ['#c9742e', '#7a4318'], ['#e3cf56', '#9c8a22']][k]; concreto(g, 96, 96, c[0], k + 2); g.strokeStyle = c[1]; g.lineWidth = 7; for (let y = 8; y < 96; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(96, y + 5); g.stroke(); } g.strokeStyle = TINTA; g.lineWidth = 5; g.strokeRect(0, 0, 96, 96); }));
  for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) {
    const x = -0.44 + i * 0.123 + entre(-0.012, 0.012), z = -0.26 + k * 0.104 + entre(-0.012, 0.012);
    if (dist(x, z, RIO) < 0.06 || dist(x, z, ESTRADA) < 0.045 || dist(x, z, RODOVIA) < 0.05 || dist(x, z, LIMITE) < 0.045 || Math.hypot(x - MEDIA[0], z - MEDIA[1]) < 0.13) continue;
    if (Math.hypot(x - A[0], z - A[1]) < 0.075 || (Math.abs(z - 0.265) < 0.03 && (Math.abs(x + 0.25) < 0.13 || Math.abs(x - 0.27) < 0.14))) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.082, 0.062), liso({ map: texLavoura((i + k) % 4) }));
    m.rotation.set(-Math.PI / 2, 0, entre(-0.15, 0.15)); m.position.set(x, 0.0022, z); regiao.add(m); lavouras.push({ m, x, z });
  }

  // fábricas, colheitadeira, mapa de propriedades e família
  const fabricas = FABRICAS.map(([x, z]) => { const f = fabrica(); f.position.set(x, 0, z); regiao.add(f); return f; });
  const colheitadeira = grupo(regiao, bloco(0.04, 0.022, 0.024, '#ff2e88'));
  { const cab = bloco(0.016, 0.014, 0.018, '#7fe3ff'); cab.position.set(-0.006, 0.029, 0); const rolo = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.044, 10), liso({ color: '#ffd400' })); rolo.rotation.x = Math.PI / 2; rolo.position.set(0.03, 0.011, 0); colheitadeira.add(cab, rolo); }
  const mapaTerras = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), liso({ map: textura(tela(512, 384, g => {
    concreto(g, 512, 384, '#f1e8d0', 12); g.fillStyle = '#ff7a1a'; g.fillRect(14, 54, 372, 316); g.lineWidth = 8; g.strokeStyle = TINTA; g.strokeRect(14, 54, 372, 316);
    for (let i = 0; i < 18; i++) { const x = 396 + (i % 3) * 34, y = 54 + Math.floor(i / 3) * 53; g.fillStyle = '#ffd400'; g.fillRect(x, y, 30, 48); g.lineWidth = 3; g.strokeRect(x, y, 30, 48); }
    estencil(g, 'TERRAS NO CENÁRIO', 16, 28, 34, '#fff'); estencil(g, '1 PROPRIETÁRIO', 200, 200, 32, '#fff', TINTA, 'center'); estencil(g, '18 FAMÍLIAS', 446, 22, 18, '#ffd400', TINTA, 'center');
  })) }));
  mapaTerras.rotation.x = -0.95; mapaTerras.position.set(-0.33, 0.085, -0.215); regiao.add(mapaTerras);
  const familia = grupo(regiao, pessoa('#ff2e88', '#8d5524'), pessoa('#2f6bff', '#c68642'), pessoa('#ffd400', '#8d5524', { altura: 0.024 }));
  const caminhoFamilia = [[-0.445, 0.24], [-0.38, 0.125], [-0.28, 0.1], [-0.215, 0.07]];
  const setaFamilia = seta([new THREE.Vector3(-0.445, 0.03, 0.235), new THREE.Vector3(-0.37, 0.125, 0.16), new THREE.Vector3(-0.275, 0.115, 0.1), new THREE.Vector3(-0.215, 0.062, 0.072)], '#ff2e88', 0.005); regiao.add(setaFamilia);

  // conurbação: ônibus que cruza a divisa
  const rotaBus = [[-0.2, 0.086], [0.05, 0.092], [0.26, 0.104]];
  const fluxos = grupo(regiao, fita(rotaBus, 0.012, '#00d0d9', 0.0078, { passo: 0.028 }));
  fluxos.add(seta([new THREE.Vector3(-0.19, 0.07, 0.085), new THREE.Vector3(0.03, 0.13, 0.092), new THREE.Vector3(0.24, 0.07, 0.102)], '#00d0d9'));
  const busRegiao = [onibus('#00d0d9'), onibus('#ffd400')]; busRegiao.forEach(b => fluxos.add(b));

  // desconcentração: fábrica que muda, fluxos e sede
  const unidade = fabrica(); regiao.add(unidade);
  const trajetoUnidade = [[-0.145, 0.17], [0.05, 0.14], [0.27, 0.105], [0.315, -0.02], [0.36, -0.17]];
  const sede = grupo(regiao, bloco(0.032, 0.095, 0.03, '#7b2ff7')); sede.position.set(A[0] - 0.008, 0.001, A[1] - 0.012);
  const placaMedia = cartaz('CIDADE MÉDIA', 0.12, { fundo: '#00d0d9' }); placaMedia.position.set(MEDIA[0] + 0.03, 0.085, MEDIA[1] - 0.07); regiao.add(placaMedia);
  const placaSede = cartaz('SEDE E SERVIÇOS', 0.12, { fundo: '#ff2e88', tinta: '#fff' }); placaSede.position.set(A[0] - 0.008, 0.125, A[1] - 0.012); regiao.add(placaSede);
  const fluxoRede = grupo(regiao), pontosTrab = bolas(fluxoRede, 7, '#ffd400', 0.006), pontosMerc = bolas(fluxoRede, 7, '#00d0d9', 0.006);

  // ================= BAIRRO =================
  const RIO_B = [[-0.5, -0.27], [-0.2, -0.255], [0.05, -0.285], [0.25, -0.25], [0.5, -0.265]];
  const VALA = [[0.3, 0.1], [0.275, 0.0], [0.215, -0.1], [0.2, -0.245]];
  const CAMINHO = [[0.385, 0.19], [0.31, 0.105], [0.02, 0.105], [-0.3, 0.105], [-0.355, 0.055]];
  const ESCOLA = [-0.36, 0.015], UBS = [-0.13, 0.015], ETE = [-0.42, -0.19];
  const chaoB = tela(1024, 676, g => {
    concreto(g, 1024, 676, '#b9b2a4', 61);
    const r = sorteador(77);
    for (let i = 0; i < 70; i++) spray(g, 560 + r() * 460, 60 + r() * 600, 20 + r() * 50, ['#a8794a', '#8f6a44', '#c29a66'][i % 3], 0.5);
    for (let i = 0; i < 26; i++) spray(g, r() * 480, 60 + r() * 600, 16 + r() * 34, ['#8fd06a', '#ff9ecb', '#7fd9ee'][i % 3], 0.42);
    g.lineCap = 'round';
    const rua = (pts, l, cor) => { g.strokeStyle = cor; g.lineWidth = l; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(...p))); g.stroke(); };
    for (const z of [0.105, -0.07, 0.235]) { rua([[-0.49, z], [-0.01, z]], 42, TINTA); rua([[-0.49, z], [-0.01, z]], 34, '#6f6a76'); }
    rua([[0, 0.31], [0, -0.22]], 58, TINTA); rua([[0, 0.31], [0, -0.22]], 48, '#6f6a76');
    rua([[0.01, 0.105], [0.32, 0.105], [0.39, 0.2]], 24, '#8a6f52'); rua([[0.455, 0.31], [0.455, -0.2]], 40, '#6f6a76');
    g.setLineDash([18, 18]); rua([[0, 0.31], [0, -0.22]], 4, '#ffd400'); g.setLineDash([]);
    const [a, b] = px(-0.25, 0.292); estencil(g, 'JARDIM DAS FLORES', a, b, 32, '#fff', TINTA, 'center');
    const [c, d] = px(0.22, 0.292); estencil(g, 'ALTO DA PEDRA', c, d, 32, '#ffd400', TINTA, 'center');
  });
  bairro.add(placaChao(chaoB));
  bairro.add(fita(RIO_B, 0.062, '#1f9ad6', 0.004), fita(RIO_B, 0.016, '#8fe0ff', 0.0046, { passo: 0.055 }));
  const divisaB = grupo(bairro, fita([[0.485, -0.33], [0.49, 0.33]], 0.01, TINTA, 0.0058, { passo: 0.03 }), fita([[0.485, -0.33], [0.49, 0.33]], 0.0052, '#ffd400', 0.0064, { passo: 0.03 }));

  const casasJ = [], casasA = [], casasTrecho = [];
  for (let i = 0; i < 7; i++) for (const z of [-0.185, -0.125, -0.015, 0.045, 0.17, 0.2]) {
    const x = -0.44 + i * 0.062;
    if ([ESCOLA, UBS].some(p => Math.abs(x - p[0]) < 0.06 && Math.abs(z - p[1]) < 0.05) || (x < -0.38 && z < -0.1)) continue;
    casasJ.push({ x, z, w: 0.034, d: 0.027, h: entre(0.024, 0.034), v: i + Math.round(z * 50) + 60 });
  }
  for (let i = 0; i < 12; i++) for (let k = 0; k < 14; k++) {
    const x = 0.065 + i * 0.033 + entre(-0.006, 0.006), z = -0.22 + k * 0.035 + entre(-0.006, 0.006);
    if (x > 0.425 || z > 0.268 || dist(x, z, VALA) < 0.025 || dist(x, z, [[0.01, 0.105], [0.32, 0.105], [0.39, 0.2]]) < 0.025 || sorte() < 0.3) continue;
    const noTrecho = x < 0.21 && z > 0.12;
    (noTrecho ? casasTrecho : casasA).push({ x, z, w: entre(0.021, 0.03), d: entre(0.019, 0.027), h: entre(0.017, 0.03), v: Math.floor(sorte() * 3), giro: entre(-0.45, 0.45) });
  }
  const attJ = loteDePredios(bairro, casasJ, PALETAS), attA = loteDePredios(bairro, casasA, PRECARIAS, true);
  const trechoRuim = grupo(bairro), trechoBom = grupo(bairro);
  loteDePredios(trechoRuim, casasTrecho, PRECARIAS, true)(() => 1);
  loteDePredios(trechoBom, casasTrecho.map(c => ({ ...c, giro: 0, w: 0.026, d: 0.024, h: 0.028, v: Math.round(c.x * 300) })), PALETAS)(() => 1);

  const equipamento = ([x, z], cor, nome, simbolo) => {
    const g = grupo(bairro, bloco(0.08, 0.034, 0.052, cor)); g.position.set(x, 0.001, z);
    if (simbolo === 'cruz') { for (const [w, h] of [[0.03, 0.01], [0.01, 0.03]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), liso({ color: '#e4143c' })); m.position.set(0, 0.018, 0.0272 + w * 0.001); g.add(m); } }
    else { const mastro = bloco(0.004, 0.05, 0.004, '#fff', false); mastro.position.set(0.033, 0.058, 0); const flam = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.013), liso({ color: '#ff2e88' })); flam.position.set(0.045, 0.078, 0); g.add(mastro, flam); }
    const p = cartaz(nome, 0.09); p.position.y = 0.062; g.add(p);
    return g;
  };
  equipamento(ESCOLA, '#ffd400', 'ESCOLA', 'bandeira'); equipamento(UBS, '#ffffff', 'SAÚDE (UBS)', 'cruz');
  for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 18), [liso({ color: '#b9c0c9' }), liso({ color: ['#8a6a3a', '#7f9c6a', '#4fd6ff'][i] }), liso({ color: TINTA })]); t.position.set(ETE[0] + i * 0.046, 0.007, ETE[1]); bairro.add(t); }
  const placaETE = cartaz('TRATAMENTO', 0.085, { fundo: '#8ee000' }); placaETE.position.set(ETE[0] + 0.046, 0.05, ETE[1]); bairro.add(placaETE);

  const ponto = (x, z) => { const g = grupo(bairro, bloco(0.004, 0.03, 0.004, '#fff'), bloco(0.022, 0.014, 0.004, '#2f6bff')); g.children[1].position.y = 0.035; g.position.set(x, 0, z); return g; };
  ponto(-0.4, 0.133); ponto(-0.22, 0.133); ponto(-0.05, 0.133); ponto(0.432, 0.275);
  const pontosNovos = grupo(bairro, ponto(0.14, 0.128), ponto(0.3, 0.128));
  const busJardim = [onibus('#00d0d9'), onibus('#ff2e88'), onibus('#ffd400')]; busJardim.forEach(b => bairro.add(b));
  const busAlto = onibus('#c9c4bb'); bairro.add(busAlto);
  const busNovo = grupo(bairro, onibus('#00d0d9'), onibus('#8ee000'));

  const monte = (x, z) => { const g = grupo(bairro); const r = sorteador(Math.round(x * 900 + z * 700) + 4000); for (let i = 0; i < 16; i++) { const b = bloco(0.008 + r() * 0.008, 0.006 + r() * 0.008, 0.008 + r() * 0.008, ['#ff2e88', '#ffd400', '#00d0d9', '#6f665c', '#8ee000', '#fff'][i % 6], false); b.position.set((r() - 0.5) * 0.045, 0.004 + r() * 0.012, (r() - 0.5) * 0.034); b.rotation.set(r(), r(), r()); g.add(b); } g.position.set(x, 0, z); return g; };
  const lixos = [monte(0.135, -0.035), monte(0.345, -0.19), monte(0.405, 0.055), monte(0.24, 0.21)];
  const lixeiras = (x, z) => { const g = grupo(bairro); ['#2f6bff', '#ff3b5c', '#3ddc5a', '#ffd400'].forEach((c, i) => { const b = bloco(0.012, 0.02, 0.012, c); b.position.set(i * 0.016, 0.01, 0); g.add(b); }); g.position.set(x, 0, z); return g; };
  const lixeirasAlto = grupo(bairro, lixeiras(0.11, -0.04), lixeiras(0.33, -0.19), lixeiras(0.36, 0.06)), triagem = grupo(lixeirasAlto, bloco(0.07, 0.03, 0.045, '#00d0d9')); triagem.children[0].position.set(0.37, 0.015, -0.12);
  const lixeirasJardim = grupo(bairro, lixeiras(-0.3, -0.045), lixeiras(-0.12, -0.045));

  const vala = grupo(bairro, fita(VALA, 0.018, '#7a4a1e', 0.0075), fita(VALA, 0.006, '#c08a3a', 0.0082, { passo: 0.03 }));
  const manchaRio = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), liso({ color: '#8a6a2a', transparent: true, opacity: 0.85 })); manchaRio.rotation.x = -Math.PI / 2; manchaRio.scale.set(1.5, 0.6, 1); manchaRio.position.set(0.215, 0.0068, -0.255); bairro.add(manchaRio);
  const dejetos = bolas(bairro, 7, '#8a5a1e', 0.0052);
  const tubosJardim = [[[-0.47, 0.105], [-0.04, 0.105]], [[-0.47, -0.07], [-0.04, -0.07]], [[-0.04, 0.235], [-0.04, -0.07], [-0.4, -0.07], [-0.42, -0.19], [-0.43, -0.26]]];
  const redeJardim = grupo(bairro, ...tubosJardim.map(l => fita(l, 0.008, '#7ee8ff', 0.0092)));
  const redeNova = grupo(bairro, fita(VALA, 0.01, '#7ee8ff', 0.01), fita([[0.4, 0.19], [0.31, 0.112], [0.06, 0.112], [0.02, -0.07], [-0.04, -0.07]], 0.01, '#7ee8ff', 0.01));

  // moradores diversos
  const moradores = [
    { f: pessoa('#ff2e88', '#5c3a21'), x: 0.355, z: 0.155 }, { f: pessoa('#2f6bff', '#f1c27d', { cadeira: true }), x: -0.2, z: 0.082 },
    { f: pessoa('#8ee000', '#c68642', { bengala: true, cabelo: '#e8e4dc' }), x: -0.29, z: 0.135 }, { f: pessoa('#ffd400', '#8d5524', { altura: 0.025 }), x: 0.27, z: 0.135 },
    { f: pessoa('#7b2ff7', '#e0ac69', { cabelo: '#a8431e' }), x: 0.12, z: 0.075 }, { f: pessoa('#00d0d9', '#8d5524'), x: -0.075, z: 0.135 },
  ];
  moradores.forEach(m => { m.f.position.set(m.x, 0.001, m.z); bairro.add(m.f); });
  const viajante = pessoa('#ffd400', '#5c3a21', { altura: 0.05 }); bairro.add(viajante);
  const trilha = fita(CAMINHO, 0.011, '#ffd400', 0.011, { passo: 0.026 }); bairro.add(trilha);

  // camadas de informação
  const anel = (x, z, cor, r = 0.03) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.72, r, 26), liso({ color: cor, transparent: true, opacity: 0.95, depthTest: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.045, z); m.renderOrder = 4; return m; };
  const camadaMoradia = grupo(bairro, anel(0.15, 0.19, '#ff2e88', 0.06), anel(0.32, -0.13, '#ff2e88', 0.055), anel(0.37, -0.02, '#ff2e88', 0.04), anel(-0.31, -0.14, '#3ddc5a', 0.05), anel(-0.2, 0.185, '#3ddc5a', 0.05));
  const camadaMobil = grupo(bairro, fita([[-0.47, 0.105], [-0.02, 0.105], [-0.02, -0.07], [-0.47, -0.07]], 0.013, '#00d0d9', 0.0105), fita([[0.455, 0.31], [0.455, -0.2]], 0.01, '#00d0d9', 0.0105, { passo: 0.06 }), anel(0.432, 0.275, '#00d0d9', 0.035));
  const camadaServ = grupo(bairro, anel(ESCOLA[0], ESCOLA[1], '#ffd400', 0.065), anel(UBS[0], UBS[1], '#ffd400', 0.065), anel(ETE[0] + 0.046, ETE[1], '#7ee8ff', 0.08));

  // realces das ações do conselho
  const areaDe = (linhas) => {
    // borda de tinta por baixo e amarelo por cima, para aparecer sobre o chão e sobre as casas
    const g = grupo(bairro, ...linhas.map(l => fita(l, 0.058, TINTA, 0.035, { opacidade: 0.7 })), ...linhas.map(l => fita(l, 0.036, '#ffd400', 0.037, { opacidade: 0.82 })));
    g.children.forEach((f, i) => f.traverse(o => { if (o.isMesh) { o.material.depthTest = false; o.renderOrder = i < linhas.length ? 2 : 3; } }));
    return g;
  };
  const realces = {
    'rede-alto': areaDe([VALA, [[0.04, 0.105], [0.32, 0.105], [0.39, 0.2]]]), 'rede-jardim': areaDe([[[-0.47, 0.105], [-0.04, 0.105]], [[-0.47, -0.07], [-0.04, -0.07]]]),
    'onibus-alto': areaDe([[[0.04, 0.128], [0.34, 0.128], [0.39, 0.21]]]), 'onibus-jardim': areaDe([[[-0.47, 0.105], [-0.04, 0.105]]]),
    'seletiva-alto': areaDe([[[0.1, -0.035], [0.4, -0.035]], [[0.32, -0.19], [0.42, -0.19]], [[0.22, 0.215], [0.34, 0.215]]]), 'seletiva-jardim': areaDe([[[-0.47, -0.045], [-0.04, -0.045]]]),
    'casas-alto': areaDe([[[0.07, 0.15], [0.205, 0.15]], [[0.07, 0.2], [0.205, 0.2]], [[0.07, 0.25], [0.205, 0.25]]]), 'casas-jardim': areaDe([[[-0.45, 0.185], [-0.08, 0.185]]]),
  };

  // ================= PAINEL QUE SE LEVANTA (Brasil e corte do subsolo) =================
  const painel = grupo(conteudo); painel.position.set(0, 0.004, -0.2);
  const faces = {};
  for (const [nome, canvas, w] of [['barras', quadros.barras, 0.46], ['regioes', quadros.regioes, 0.46], ['corte', quadros.corte, 0.84]]) {
    const h = w * canvas.height / canvas.width, t = textura(canvas);
    const g = grupo(painel); const fundo = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.022, h + 0.022), liso({ color: TINTA })); fundo.position.set(0, h / 2 + 0.011, -0.002);
    const frente = new THREE.Mesh(new THREE.PlaneGeometry(w, h), liso({ map: t })); frente.position.set(0, h / 2 + 0.011, 0);
    const fitaCrepe = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.022), liso({ color: '#e8dcae', transparent: true, opacity: 0.9 })); fitaCrepe.position.set(-w / 2 + 0.01, h + 0.016, 0.002); fitaCrepe.rotation.z = 0.5;
    const fita2 = fitaCrepe.clone(); fita2.position.x = w / 2 - 0.01; fita2.rotation.z = -0.5;
    g.add(fundo, frente, fitaCrepe, fita2); faces[nome] = { g, t, w, h };
  }
  const barras3D = grupo(conteudo);
  const barra = (cor, x) => { const g = grupo(barras3D); const b = bloco(0.075, 1, 0.06, cor); g.add(b); g.position.set(x, 0.001, 0.19); return { g, b }; };
  const barraU = barra('#ff2e88', -0.085), barraR = barra('#8ee000', 0.085);
  const nomeU = cartaz('URBANA', 0.1, { fundo: '#ff2e88', tinta: '#fff' }), nomeR = cartaz('RURAL', 0.1, { fundo: '#8ee000' }); barras3D.add(nomeU, nomeR);
  const meta = grupo(barras3D, fita([[-0.19, 0.19], [0.19, 0.19]], 0.074, '#ffffff', 0, { passo: 0.04, opacidade: 0.75 }));

  // ================= estado e animação =================
  let v = { escala: 'rede', cena: 'c1', nivel: 0, flags: {} };
  let nivelAtual = 0, tempo = 0, desde = 0, subida = 1, escalaAnterior = '', chaveQuadro = '';
  const anim = {}; // progresso (0 a 1) das animações pedidas pelo aluno
  const avancarAnim = (nome, ligado, dt, dur, inst) => { anim[nome] = !ligado ? 0 : inst ? 1 : Math.min(1, (anim[nome] || 0) + dt / dur); return anim[nome]; };
  const v3 = new THREE.Vector3();

  function set(novo) {
    const mudouCena = novo.cena !== v.cena || novo.escala !== v.escala;
    v = { ...v, ...novo, flags: { ...novo.flags } };
    if (mudouCena) { desde = tempo; if (novo.escala !== escalaAnterior) subida = 0; escalaAnterior = novo.escala; }
    chaveQuadro = '';
  }

  function animar(dt, { pausado = false, instantaneo = false } = {}) {
    if (pausado) dt = 0;
    tempo += dt;
    const f = v.flags, emBairro = v.escala === 'bairro';
    subida = instantaneo ? 1 : Math.min(1, subida + dt / 0.8);
    const s = suave(subida);
    regiao.visible = !emBairro; bairro.visible = emBairro;
    bairro.scale.y = regiao.scale.y = 0.15 + 0.85 * s;

    // ---- região ----
    if (instantaneo) nivelAtual = v.nivel;
    else if (nivelAtual !== v.nivel) nivelAtual += Math.sign(v.nivel - nivelAtual) * Math.min(Math.abs(v.nivel - nivelAtual), dt * (v.nivel < nivelAtual ? 6 : 0.75));
    if (!emBairro) {
      pintarChao(nivelAtual, !!f.mancha);
      attNormais(p => fatorDe(p, nivelAtual), p => p.h * (1 + p.cresce * limitar(nivelAtual - p.s, 0, 4)));
      attDistantes(p => fatorDe(p, nivelAtual));
      for (const l of lavouras) { const tomada = predios.some(p => Math.hypot(p.x - l.x, p.z - l.z) < 0.048 && fatorDe(p, nivelAtual) > 0.2); l.m.visible = !tomada; }
      const nf = limitar((nivelAtual - 1.4) / 0.5);
      fabricas.forEach(fb => { fb.visible = nf > 0.02; fb.scale.setScalar(salto(nf)); fb.userData.fumegar(tempo); });
      colheitadeira.visible = !!f.colheitadeira;
      if (f.colheitadeira) colheitadeira.position.set(-0.31 + 0.07 * Math.sin(tempo * 0.7), 0.002, 0.225), colheitadeira.rotation.y = Math.cos(tempo * 0.7) > 0 ? 0 : Math.PI;
      mapaTerras.visible = !!f.terras;
      const af = avancarAnim('familia', f.familia, dt, 4.5, instantaneo);
      familia.visible = !!f.familia; setaFamilia.visible = !!f.familia;
      familia.children.forEach((q, i) => { naLinha(caminhoFamilia, af * (1 - i * 0.035), v3); q.position.set(v3.x + i * 0.012, 0.002 + Math.abs(Math.sin(tempo * 7 + i)) * (af < 1 ? 0.006 : 0), v3.z + (i - 1) * 0.014); });
      limites.visible = f.limites !== false;
      fluxos.visible = !!f.fluxos;
      busRegiao.forEach((b, i) => { const q = (tempo * 0.09 + i * 0.5) % 1; naLinha(rotaBus, i ? 1 - q : q, v3, 0.001); b.position.set(v3.x, 0.001, v3.z + (i ? -0.011 : 0.011)); b.rotation.y = v3.rumo; });
      const desc = v.cena === 'c7' || v.cena === 'final';
      for (const o of [unidade, sede, placaSede, placaMedia, limiteMedia]) o.visible = desc;
      attMedia(it => desc ? salto(limitar((tempo - desde - it.atraso) / 0.5 + (instantaneo ? 9 : 0))) : 0);
      const am = avancarAnim('mover', desc && f.fabricaMovida, dt, 4, instantaneo);
      naLinha(trajetoUnidade, suave(am), v3); unidade.position.set(v3.x, 0.004 + Math.sin(am * Math.PI) * 0.06, v3.z); unidade.userData.fumegar(tempo);
      fluxoRede.visible = desc && am >= 1;
      const ida = [[-0.215, 0.07], [0.05, 0.092], [0.27, 0.105], [0.315, -0.02], [0.36, -0.17]];
      pontosTrab.forEach((b, i) => { naLinha(ida, (tempo * 0.12 + i / 7) % 1, v3, 0.03); b.position.set(v3.x - 0.008, 0.026, v3.z); });
      pontosMerc.forEach((b, i) => { naLinha(ida, 1 - (tempo * 0.1 + i / 7) % 1, v3, 0.03); b.position.set(v3.x + 0.01, 0.018, v3.z); });
    }

    // ---- bairro ----
    if (emBairro) {
      const sobe = suave(limitar((tempo - desde) / 1.6 + (instantaneo ? 1 : 0)));
      attJ(() => sobe); attA((it) => sobe);
      const acoes = f.acoes || {};
      const camada = f.camada || '';
      camadaMoradia.visible = camada === 'moradia'; camadaMobil.visible = camada === 'mobilidade'; camadaServ.visible = camada === 'servicos';
      const conselho = v.cena === 'c8' || v.cena === 'final';
      redeJardim.visible = camada === 'servicos' || v.cena === 'c6';
      vala.visible = acoes.rede !== 'alto'; manchaRio.visible = acoes.rede !== 'alto'; redeNova.visible = acoes.rede === 'alto';
      dejetos.forEach((b, i) => { b.visible = vala.visible; naLinha(VALA, (tempo * 0.16 + i / 7) % 1, v3, 0.012); b.position.copy(v3); });
      lixos.forEach((m, i) => { m.visible = acoes.seletiva !== 'alto'; });
      lixeirasAlto.visible = acoes.seletiva === 'alto'; lixeirasJardim.visible = acoes.seletiva === 'jardim';
      trechoRuim.visible = acoes.casas !== 'alto'; trechoBom.visible = acoes.casas === 'alto';
      pontosNovos.visible = acoes.onibus === 'alto'; busNovo.visible = acoes.onibus === 'alto';
      busJardim.forEach((b, i) => { b.visible = i < 2 || acoes.onibus === 'jardim'; const q = (tempo * 0.09 + i / (acoes.onibus === 'jardim' ? 3 : 2)) % 1; b.position.set(lerp(-0.47, -0.05, q), 0.002, 0.092); });
      const qa = (tempo * 0.028) % 1.6; busAlto.visible = qa < 1; busAlto.position.set(0.455, 0.002, lerp(0.3, -0.2, qa)); busAlto.rotation.y = Math.PI / 2;
      busNovo.children.forEach((b, i) => { const q = (tempo * 0.085 + i * 0.5) % 1; b.position.set(lerp(0.04, 0.33, q), 0.002, 0.098); });
      for (const [k, g] of Object.entries(realces)) { const [acao, local] = k.split('-'); g.visible = conselho && acoes[acao] === local; }
      const av = avancarAnim('morador', f.morador, dt, 9, instantaneo);
      viajante.visible = !!f.morador; trilha.visible = !!f.morador || camada === 'mobilidade';
      if (f.morador) { naLinha(CAMINHO, av, v3); viajante.position.set(v3.x, 0.002 + (av < 1 ? Math.abs(Math.sin(tempo * 8)) * 0.007 : 0), v3.z); }
      moradores.forEach((m, i) => { m.f.position.y = 0.001 + Math.max(0, Math.sin(tempo * 1.7 + i * 2)) * 0.002; });
      const pulso = 1 + 0.12 * Math.sin(tempo * 4);
      for (const g of [camadaMoradia, camadaMobil, camadaServ]) g.children.forEach(a => { if (a.isMesh) a.scale.setScalar(pulso); });
    }

    // ---- painel e barras (escala Brasil e corte) ----
    const qual = f.quadro || '';
    const alvo = avancarAnim('painel', !!qual, dt, 0.7, instantaneo);
    painel.visible = !!qual; painel.rotation.x = -Math.PI / 2 * (1 - suave(alvo));
    painel.position.z = qual === 'corte' ? -0.31 : -0.2;
    for (const [nome, face] of Object.entries(faces)) face.g.visible = nome === qual;
    barras3D.visible = qual === 'barras';
    if (qual === 'barras') {
      const { ano, modo } = f.barras;
      const chave = 'b' + ano + modo;
      if (chave !== chaveQuadro) { chaveQuadro = chave; desenharBarras(quadros.barras.getContext('2d'), { ano, modo, linha50: true }); faces.barras.t.needsUpdate = true; }
      const d = POPULACAO[ano], vals = modo === 'milhoes' ? [d.urbana, d.rural] : [d.pu, 100 - d.pu], max = modo === 'milhoes' ? 180 : 100;
      [barraU, barraR].forEach((q, i) => {
        const h = Math.max(0.004, 0.2 * (vals[i] || 0) / max);
        q.h = instantaneo || q.h === undefined ? h : q.h + (h - q.h) * Math.min(1, dt * 4);
        q.b.scale.y = q.h; q.b.position.y = q.h / 2;
        const placaNome = i ? nomeR : nomeU; placaNome.position.set(q.g.position.x, q.h + 0.025, 0.19);
      });
      meta.visible = modo === 'porcento'; meta.position.y = 0.1;
    } else if (qual === 'regioes') {
      const av = avancarAnim('curvas', true, dt, 2, instantaneo), chave = 'r' + f.regioes.join() + av.toFixed(2);
      if (chave !== chaveQuadro) { chaveQuadro = chave; desenharRegioes(quadros.regioes.getContext('2d'), { selecao: f.regioes, rodovias: f.rodovias, avanco: av }); faces.regioes.t.needsUpdate = true; }
    } else if (qual === 'corte') {
      const t = instantaneo ? 0.8 : (tempo * 0.13) % 1;
      const chave = 'c' + f.rota + t.toFixed(3);
      if (chave !== chaveQuadro) { chaveQuadro = chave; desenharCorte(quadros.corte.getContext('2d'), { rota: f.rota, t }); faces.corte.t.needsUpdate = true; }
    }
    if (qual !== 'regioes') anim.curvas = 0;
  }

  // repete as animações da etapa atual
  function repetir() {
    for (const k of Object.keys(anim)) if (k !== 'painel') anim[k] = 0;
    desde = tempo; subida = 0; chaveQuadro = '';
    nivelAtual = Math.max(0, v.nivel - 1);
  }

  // etiquetas HTML presas à maquete
  function etiquetas(vista) {
    const r = [], t = (id, texto, x, y, z, tipo = 'info', icone = 'ponto') => r.push({ id, texto, pos: new THREE.Vector3(x, y, z), tipo, icone });
    const f = vista.flags || {};
    if (vista.cena === 'c2') {
      t('colheitadeira', 'Colheitadeira', -0.31, 0.07, 0.225, 'toque', 'maquina'); t('terras', 'Mapa das propriedades', -0.33, 0.15, -0.21, 'toque', 'mapa'); t('fabrica', 'Fábrica', -0.34, 0.1, 0.2, 'toque', 'fabrica');
      if (f.familia) t('fam', 'Êxodo rural: campo → cidade', -0.33, 0.13, 0.12, 'info', 'seta');
    }
    if (vista.cena === 'c4') { if (f.limites !== false) t('lim', 'Limite municipal', 0.056, 0.02, -0.2, 'info', 'linha'); if (f.fluxos) t('bus', 'Ônibus diário entre os municípios', 0.03, 0.15, 0.09, 'info', 'onibus'); }
    if (vista.cena === 'c7') {
      if (!f.fabricaMovida) t('terreno', 'Terreno', -0.12, 0.1, 0.19, 'toque', 'casa');
      t('rodovia', 'Rodovia', 0.325, 0.04, -0.03, 'toque', 'linha'); t('incentivo', 'Incentivo fiscal', 0.42, 0.06, -0.17, 'toque', 'moeda');
      t('sede', 'Sede e serviços ficam aqui', A[0], 0.12, A[1], 'info', 'ponto');
      t('unidade', f.fabricaMovida ? 'Fábrica agora na cidade média' : 'Fábrica na metrópole', f.fabricaMovida ? 0.36 : -0.145, 0.08, f.fabricaMovida ? -0.17 : 0.17, 'info', 'fabrica');
    }
    if (vista.cena === 'c5' || vista.cena === 'c8') {
      t('esgoto', 'Esgoto a céu aberto', 0.235, 0.075, -0.13, 'problema', 'gota'); t('onibus', 'Ponto distante', 0.41, 0.085, 0.27, 'problema', 'onibus');
      t('lixo', 'Lixo acumulado', 0.37, 0.07, -0.19, 'problema', 'lixo'); t('moradia', 'Moradias precárias', 0.15, 0.085, 0.2, 'problema', 'casa'); t('distancia', 'Escola e saúde longe', 0.07, 0.105, 0.04, 'problema', 'escola');
    }
    if (vista.cena === 'c8') {
      const resolve = { esgoto: 'rede', onibus: 'onibus', lixo: 'seletiva', moradia: 'casas' };
      for (const e of r) if (f.acoes?.[resolve[e.id]] === 'alto') { e.tipo = 'atendido'; e.texto = 'Com ação: ' + e.texto; }
    }
    return r;
  }

  const previa = new THREE.Group(); previa.visible = false;
  {
    const folha = new THREE.Mesh(new THREE.PlaneGeometry(L, P), liso({ map: textura(tela(1024, 676, (g, w, h) => { concreto(g, w, h, '#5a5463', 3); spray(g, 220, 220, 170, '#ff2e88', 0.8); spray(g, 640, 430, 210, '#00d0d9', 0.7); spray(g, 840, 180, 140, '#ffd400', 0.7); estencil(g, 'A MAQUETE VAI FICAR AQUI', w / 2, h / 2 - 20, 54, '#fff', TINTA, 'center'); estencil(g, 'ESTA BORDA PERTO DE VOCÊ ↓', w / 2, h - 70, 40, '#ffd400', TINTA, 'center'); })), transparent: true, opacity: 0.6, depthWrite: false }));
    folha.rotation.x = -Math.PI / 2; previa.add(folha);
    const moldura = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, 0.1, P)), new THREE.LineBasicMaterial({ color: '#ffd400' })); moldura.position.y = 0.05; previa.add(moldura);
  }
  raiz.add(previa);

  return { grupo: raiz, conteudo, previa, set, animar, repetir, etiquetas, nivel: () => nivelAtual, anim, predios };
}
