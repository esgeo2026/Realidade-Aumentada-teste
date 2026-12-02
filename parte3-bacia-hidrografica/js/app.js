// Programa da atividade: maquete 3D, chuva, percurso da gota, corte e Realidade Aumentada.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ligarChromebook } from './chromebook.js';
import { ligarCameraBacia } from './camera-bacia.js';
import { novoEstado, avancar, pesos, fundura, nomeDoNivel, leitura } from './simulacao.js';
import { CONCEITO, ROTULOS, GOTA, TEXTO_DIVISOR, TEXTO_CORTE, DESAFIO, QUIZ, AVISO, CREDITOS } from './conteudo.js';

const $ = id => document.getElementById(id);
const v3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const palco = $('palco');
const PARADO = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------- cena ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
palco.appendChild(renderer.domElement);
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.01, 20);
function iluminar(onde) {
  onde.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 2.1));
  const sol = new THREE.DirectionalLight(0xfff3dd, 1.9); sol.position.set(-0.5, 1, 0.4); onde.add(sol);
}
iluminar(cena);
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.enableDamping = true; orbita.minDistance = 0.18; orbita.maxDistance = 1.8; orbita.maxPolarAngle = 1.5;

const mesa = new THREE.Group(); cena.add(mesa);       // posição na sala (RA)
const maquete = new THREE.Group(); mesa.add(maquete); // a maquete, em metros

// ---------------- estado da tela ----------------
let dados, estado = novoEstado(), pausado = false, relogio = 0;
let modo = 'tela';            // 'tela', 'ra' (WebXR), 'cartao' ou 'fixa' (câmera parada)
let fixa = null;
let cameraAtiva = camera;
let vista = 'perspectiva', voo = null, painel = null, nomesVisiveis = true;
let destaqueDivisor = false, gota = null, desafio = null, escolhido = null, rotuloPonto = false;
const pecas = {}, nomes = [];

// ---------------- carregar a maquete ----------------
new GLTFLoader().load('modelo/bacia.glb', gltf => {
  maquete.add(gltf.scene);
  dados = gltf.scene.userData;
  gltf.scene.traverse(o => {
    if (o.name) pecas[o.name] = o;
    if (o.isMesh) {
      const m = o.material;
      m.side = THREE.DoubleSide;
      if (m.transparent) m.depthWrite = !/Agua|Chuva/.test(m.name);
    }
  });
  pecas.Rotulos.visible = false;
  prepararAgua(); prepararChuva(); prepararParticulas(); prepararSetas(); prepararDivisor();
  prepararPontoNoRio(); prepararLinhaCorte(); prepararGota(); prepararNomes(); desenharCorte();
  $('carregando').hidden = true; window.maquetePronta = true;
  enquadrar('perspectiva', true);
  renderer.setAnimationLoop(quadro);
}, undefined, () => { $('carregando').textContent = 'Não consegui carregar a maquete (modelo/bacia.glb). Confira a internet e recarregue a página.'; });

$('aviso').textContent = AVISO;
function avisar(texto, tempo = 0) {
  const m = $('mensagem'); m.textContent = texto; m.hidden = !texto;
  clearTimeout(avisar.t); if (tempo) avisar.t = setTimeout(() => { m.hidden = true; }, tempo);
}
$('mensagem').addEventListener('click', () => avisar(''));

// ---------------- água ----------------
let aguaRio, aguaAfl;
const malhaDe = o => o.isMesh ? o : o.children.find(c => c.isMesh);
function prepararAgua() { aguaRio = malhaDe(pecas.Agua_Rio_Principal); aguaAfl = malhaDe(pecas.Agua_Afluentes); for (const m of [aguaRio, aguaAfl]) { m.frustumCulled = false; m.renderOrder = 1; } }
function aplicarAgua() {
  aguaRio.morphTargetInfluences.splice(0, 2, ...pesos(estado.nivelRio));
  aguaAfl.morphTargetInfluences.splice(0, 2, ...pesos(estado.nivelAfluentes));
}
// altura da superfície do rio no ponto i do rio principal
const alturaRio = i => { const p = dados.principal[i]; return p[1] + fundura(dados.canal.niveis, estado.nivelRio) * p[3]; };

// ---------------- chuva ----------------
let gotas, origemGotas;
function prepararChuva() {
  const modeloGota = malhaDe(pecas.Gota_0);
  origemGotas = [];
  for (let i = 0; pecas['Gota_' + i]; i++) origemGotas.push(pecas['Gota_' + i].position.clone());
  const base = origemGotas.slice();
  for (let k = 1; k < 3; k++) base.forEach((p, i) => origemGotas.push(new THREE.Vector3(p.x + 0.009 * Math.sin(i * 7 + k), p.y, p.z + 0.009 * Math.cos(i * 3 + k))));
  gotas = new THREE.InstancedMesh(modeloGota.geometry, modeloGota.material, origemGotas.length);
  gotas.frustumCulled = false; gotas.count = 0; maquete.add(gotas);
  pecas.Chuva.visible = false;
}
const aux = new THREE.Object3D();
function animarChuva() {
  const r = estado.chuva;
  gotas.count = r < 0.02 ? 0 : Math.round(origemGotas.length * (r < 0.5 ? 0.22 + r * 0.35 : r));
  for (let i = 0; i < gotas.count; i++) {
    // embaralha a ordem para a chuva leve cobrir as três nuvens
    const p = origemGotas[(i * 37) % origemGotas.length];
    const queda = (relogio * (0.9 + r * 0.7) + (i * 0.6180339) % 1) % 1;
    aux.position.set(p.x, 0.150 - queda * 0.085, p.z);
    aux.scale.set(1, 0.7 + r * 0.7, 1); aux.updateMatrix(); gotas.setMatrixAt(i, aux.matrix);
  }
  gotas.instanceMatrix.needsUpdate = true;
  const nuvem = Math.min(1, r / 0.3);
  pecas.Nuvens.visible = nuvem > 0.02;
  pecas.Nuvens.scale.setScalar(nuvem * (0.82 + 0.18 * r));
  const cinza = 1 - 0.45 * Math.max(0, (r - 0.35) / 0.65);
  pecas.Nuvens.traverse(o => { if (o.isMesh) o.material.color.setScalar(cinza); });
}

// ---------------- escoamento e infiltração ----------------
let pEscoa, pInfiltra, pFace, caminhos;
function nuvemDePontos(n, cor, raio, opacidade = 1) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(raio, 6, 5), new THREE.MeshBasicMaterial({ color: cor, transparent: opacidade < 1, opacity: opacidade, depthWrite: opacidade === 1 }), n);
  m.frustumCulled = false; m.count = 0; maquete.add(m); return m;
}
function medir(pontos) {
  const p = pontos.map(a => a.isVector3 ? a : v3(a)), d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + p[i].distanceTo(p[i - 1]));
  return { p, d, total: d[d.length - 1] };
}
function naLinha(l, s, alvo) {
  s = Math.max(0, Math.min(l.total, s));
  let i = 1; while (i < l.d.length - 1 && l.d[i] < s) i++;
  return alvo.lerpVectors(l.p[i - 1], l.p[i], (s - l.d[i - 1]) / ((l.d[i] - l.d[i - 1]) || 1));
}
function prepararParticulas() {
  caminhos = dados.escoamento.map(medir);
  pEscoa = nuvemDePontos(caminhos.length * 3, 0x9fe0ff, 0.00135);
  pInfiltra = nuvemDePontos(dados.infiltracao.length, 0x2f7fd0, 0.0016, 0.85);
  pFace = nuvemDePontos(dados.faces.length * 2, 0x55b7ff, 0.0012);
}
function animarParticulas() {
  const fluxo = Math.min(1, estado.encosta / 0.55);
  const n = fluxo < 0.015 ? 0 : Math.round(pEscoa.instanceMatrix.count * (0.15 + 0.85 * fluxo));
  for (let i = 0; i < n; i++) {
    const k = (i * 29) % pEscoa.instanceMatrix.count, c = caminhos[k % caminhos.length];
    const s = (relogio * 0.028 + c.total * ((k % 3) / 3 + (k * 0.137) % 0.3)) % c.total;
    naLinha(c, s, aux.position); aux.scale.setScalar(0.65 + 0.5 * fluxo); aux.updateMatrix(); pEscoa.setMatrixAt(i, aux.matrix);
  }
  pEscoa.count = n; pEscoa.instanceMatrix.needsUpdate = true;
  // gotas que afundam no solo
  const inf = Math.min(1, estado.infiltracao / 0.26);
  pInfiltra.count = Math.round(dados.infiltracao.length * inf);
  for (let i = 0; i < pInfiltra.count; i++) {
    const q = (relogio * 0.55 + i * 0.381) % 1, p = dados.infiltracao[i];
    aux.position.set(p[0], p[1] + 0.002 - q * 0.004, p[2]); aux.scale.set(1 + q * 0.8, 1 - q * 0.85, 1 + q * 0.8); aux.updateMatrix(); pInfiltra.setMatrixAt(i, aux.matrix);
  }
  pInfiltra.instanceMatrix.needsUpdate = true;
  // água descendo dentro do solo, vista no corte lateral
  const solo = Math.max(inf, estado.choveu ? Math.min(1, estado.umidade * 0.8) : 0);
  pFace.count = solo < 0.05 ? 0 : Math.round(pFace.instanceMatrix.count * solo);
  for (let i = 0; i < pFace.count; i++) {
    const f = dados.faces[(i * 13) % dados.faces.length], q = (relogio * 0.2 + i * 0.4142) % 1;
    aux.position.set(f[0], f[1] - q * Math.min(0.022, f[1] - 0.004), f[2]); aux.scale.setScalar(1 - q * 0.5); aux.updateMatrix(); pFace.setMatrixAt(i, aux.matrix);
  }
  pFace.instanceMatrix.needsUpdate = true;
}

// ---------------- setas ----------------
const setas = [];
function prepararSetas() {
  const linhas = [dados.principal.map((p, i) => ({ p, i })), ...dados.afluentes.map(a => a.pontos.map(p => ({ p })))];
  linhas.forEach((l, k) => {
    const medida = medir(l.map(q => q.p.slice(0, 3)));
    const modeloSeta = malhaDe(pecas[k ? 'Seta_Afluente_' + (k - 1) : 'Seta_Rio_0']);
    const quantas = k ? 2 : 7;
    for (let i = 0; i < quantas; i++) {
      const s = new THREE.Mesh(modeloSeta.geometry, modeloSeta.material);
      s.scale.setScalar(k ? 0.7 : 0.95); s.renderOrder = 2; maquete.add(s);
      setas.push({ s, medida, k, fase: (i + 0.5) / quantas });
    }
  });
  pecas.Setas_Canais.visible = false;
  pecas.Setas_Encosta.scale.setScalar(1); pecas.Setas_Encosta.visible = false;
}
const a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
function animarSetas() {
  for (const q of setas) {
    const s = ((q.fase + relogio * (0.035 + 0.02 * estado.nivelRio) / q.medida.total * (q.k ? 0.6 : 1)) % 1) * (q.medida.total - 0.012);
    naLinha(q.medida, s, a3); naLinha(q.medida, s + 0.007, b3);
    q.s.rotation.set(0, Math.atan2(-(b3.z - a3.z), b3.x - a3.x), 0);
    let y = a3.y + 0.0032 + 0.0012 * estado.nivelAfluentes;
    if (!q.k) { const i = Math.min(dados.principal.length - 1, Math.round(s / q.medida.total * (dados.principal.length - 1))); y = alturaRio(i) + 0.0013; }
    q.s.position.set(a3.x, y, a3.z);
  }
  const fluxo = estado.encosta > 0.03;
  pecas.Setas_Encosta.visible = fluxo;
  if (fluxo) pecas.Setas_Encosta.children.forEach((s, i) => s.scale.setScalar(Math.min(1, 0.45 + estado.encosta) * (0.85 + 0.15 * Math.sin(relogio * 5 + i))));
}

// ---------------- divisor ----------------
let guiaDivisor, divisorMalha, setasDivisor = [], avisosDivisor = [];
function setaCurva(pontos, cor) {
  const curva = new THREE.CatmullRomCurve3(pontos);
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: cor });
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 30, 0.0016, 6), mat));
  const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.0048, 0.011, 8), mat);
  ponta.position.copy(curva.getPoint(1)); ponta.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curva.getTangent(1));
  g.add(ponta); maquete.add(g); return g;
}
function prepararDivisor() {
  divisorMalha = malhaDe(pecas.Divisor_de_aguas);
  const curva = new THREE.CatmullRomCurve3(dados.divisor.map(v3));
  guiaDivisor = new THREE.Mesh(new THREE.TubeGeometry(curva, 220, 0.0022, 5), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.5 }));
  guiaDivisor.visible = false; maquete.add(guiaDivisor);
  const topo = v3(dados.gotaFora[0]), fora = dados.gotaFora.map(v3);
  const d = fora[Math.min(6, fora.length - 1)].clone().sub(topo); d.y = 0; d.normalize();
  const dentroIni = topo.clone().addScaledVector(d, -0.013);
  const caminhoDentro = dados.gotaDentro.encosta.map(v3).sort((p, q) => p.distanceTo(dentroIni) - q.distanceTo(dentroIni));
  const perto = caminhoDentro[0];
  const sobe = p => p.clone().add(new THREE.Vector3(0, 0.014, 0));
  setasDivisor = [
    setaCurva([sobe(dentroIni), sobe(dentroIni.clone().addScaledVector(d, -0.014).setY(perto.y)), sobe(dentroIni.clone().addScaledVector(d, -0.030).setY(perto.y - 0.008))], 0x1f86d8),
    setaCurva([sobe(fora[0]), sobe(fora[Math.floor(fora.length * 0.4)]), sobe(fora[Math.floor(fora.length * 0.8)])], 0xd96a0b),
  ];
  avisosDivisor = [
    criarNome('para esta bacia', 'aviso', sobe(dentroIni.clone().addScaledVector(d, -0.030).setY(perto.y - 0.004))),
    criarNome('para outra bacia', 'aviso fora', sobe(fora[Math.floor(fora.length * 0.8)])),
  ];
  mostrarDivisor(false);
}
function mostrarDivisor(sim) {
  destaqueDivisor = sim; guiaDivisor.visible = sim;
  setasDivisor.forEach(s => { s.visible = sim; });
  $('btDivisor').setAttribute('aria-pressed', sim);
}

// ---------------- montante e jusante ----------------
let marcador, trechoMontante, trechoJusante, indicePonto = 0;
function prepararPontoNoRio() {
  marcador = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xd1123f });
  const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.018, 6), m); haste.position.y = 0.009;
  const bola = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 12, 10), m); bola.position.y = 0.020;
  marcador.add(haste, bola); maquete.add(marcador);
  trechoMontante = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe8741a }));
  trechoJusante = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0x7a35c9 }));
  maquete.add(trechoMontante, trechoJusante);
  moverPonto(52); mostrarPonto(false);
}
function moverPonto(porcento) {
  const n = dados.principal.length;
  indicePonto = Math.round((n - 1) * porcento / 100);
  const tubo = (de, ate) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(dados.principal.slice(de, ate + 1).map(p => new THREE.Vector3(p[0], p[1] + 0.0095, p[2]))), (ate - de) * 2, 0.0017, 6);
  trechoMontante.geometry.dispose(); trechoJusante.geometry.dispose();
  trechoMontante.geometry = tubo(0, indicePonto); trechoJusante.geometry = tubo(indicePonto, n - 1);
  const p = dados.principal[indicePonto];
  marcador.position.set(p[0], p[1] + 0.0095, p[2]);
  const nm = nomes.find(q => q.id === 'montante'), nj = nomes.find(q => q.id === 'jusante');
  const alto = (i, dx) => { const r = dados.principal[Math.max(0, Math.min(n - 1, i))]; return new THREE.Vector3(r[0] + dx, r[1] + 0.016, r[2]); };
  if (nm) nm.pos.copy(alto(indicePonto - 17, -0.004));
  if (nj) nj.pos.copy(alto(indicePonto + 17, 0.004));
  const np = nomes.find(q => q.id === 'ponto');
  if (np) np.pos.copy(alto(indicePonto, 0));
}
function mostrarPonto(sim) { rotuloPonto = sim; marcador.visible = trechoMontante.visible = trechoJusante.visible = sim; $('pontoRio').hidden = !sim; }
$('pontoControle').addEventListener('input', e => moverPonto(+e.target.value));

// ---------------- nomes sobre a maquete ----------------
function criarNome(texto, classe, pos, id) {
  const b = document.createElement('button');
  b.className = 'nome ' + classe; b.textContent = texto; b.hidden = true;
  $('nomes').appendChild(b);
  const q = { el: b, pos, id, largura: 0 };
  nomes.push(q); return q;
}
function prepararNomes() {
  for (const [id, r] of Object.entries(ROTULOS)) {
    const p = dados.rotulos[id] ? v3(dados.rotulos[id]) : new THREE.Vector3();
    const q = criarNome(r.nome, (r.extra ? 'extra ' : '') + (id === 'montante' || id === 'jusante' ? id : ''), p, id);
    q.el.addEventListener('click', () => abrirRotulo(id));
  }
  const ponto = criarNome('Montante e jusante', '', new THREE.Vector3(), 'ponto');
  ponto.el.addEventListener('click', () => abrirRotulo('ponto'));
  moverPonto(52);
}
function nomeVisivel(q) {
  if (desafio || quiz) return false;
  if (!q.id) return destaqueDivisor && !gota;
  if (gota) return q.id === 'exutorio';
  if (!nomesVisiveis) return false;
  const doPonto = q.id === 'montante' || q.id === 'jusante';
  if (doPonto !== rotuloPonto && (doPonto || q.id === 'ponto')) return false;
  if (painel === 'chuva' && innerWidth < 600) return false; // deixa a chuva à vista
  if (destaqueDivisor) return q.id === 'divisor';
  if (painel === 'corte') return q.id === 'cultivo' || q.id === 'casas' || q.id === 'principal';
  // em tela pequena, os nomes extras aparecem só de perto, para não encobrir a maquete
  if (ROTULOS[q.id]?.extra && (innerWidth < 600 || painel) && (modo !== 'tela' || camera.position.distanceTo(orbita.target) > 0.55)) return false;
  if (painel === 'info' && escolhido && innerWidth < 600) return rotuloPonto ? (q.id === 'montante' || q.id === 'jusante') : q.id === escolhido;
  return true;
}
const tela = new THREE.Vector3(), naCamera = new THREE.Vector3(), posCam = new THREE.Vector3();
function posicionarNomes() {
  const cam = modo === 'ra' ? renderer.xr.getCamera() : cameraAtiva;
  const olho = modo === 'ra' && cam.cameras.length ? cam.cameras[0] : cam;
  const alvo = modo === 'cartao' ? cartao.renderer.domElement : renderer.domElement;
  const ret = modo === 'ra' ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : alvo.getBoundingClientRect();
  maquete.updateWorldMatrix(true, false);
  olho.getWorldPosition(posCam);
  const limiteCima = $('topo').getBoundingClientRect().bottom + 4;
  const limiteBaixo = (innerWidth >= 900 && innerWidth > innerHeight) ? innerHeight - 8 : $('base').firstElementChild ? Math.min(...[...$('base').children].filter(c => !c.hidden).map(c => c.getBoundingClientRect().top)) - 4 : innerHeight;
  const postos = [], lista = [];
  const visivelNoAmbiente = mesa.visible && (modo !== 'cartao' || cartao.achou) && (modo !== 'fixa' || (fixa.visivel && !fixa.calibrando));
  for (const q of nomes) {
    let mostra = visivelNoAmbiente && nomeVisivel(q);
    if (mostra) {
      naCamera.copy(q.pos).applyMatrix4(maquete.matrixWorld);
      tela.copy(naCamera).project(olho);
      const x = ret.left + (tela.x + 1) / 2 * ret.width, y = ret.top + (1 - tela.y) / 2 * ret.height;
      mostra = tela.z < 1 && x > 4 && x < innerWidth - 4 && y > limiteCima && y < limiteBaixo;
      if (mostra) lista.push({ q, x, y, prioridade: (q.id === escolhido ? -10 : 0) + (ROTULOS[q.id]?.extra ? 1 : 0) });
    }
    if (!mostra) q.el.hidden = true;
  }
  // desencontra nomes que ficariam um em cima do outro: sobe o nome e alonga a haste
  lista.sort((a, b) => a.prioridade - b.prioridade || b.y - a.y);
  for (const { q, x, y } of lista) {
    q.el.hidden = false;
    if (!q.largura) q.largura = q.el.offsetWidth;
    const w = q.largura, h = 32;
    const cx = Math.max(w / 2 + 3, Math.min(innerWidth - w / 2 - 3, x));
    let topo = y - h - 10, tentativas = 0;
    const bate = t => postos.some(o => Math.abs(o.x - cx) < (o.w + w) / 2 + 3 && Math.abs(o.y - t) < h + 2);
    while (bate(topo) && tentativas++ < 6) topo -= h + 3;
    if (bate(topo) || topo < limiteCima - 8) { q.el.hidden = true; continue; }
    postos.push({ x: cx, y: topo, w });
    q.el.style.transform = `translate(${Math.round(cx - w / 2)}px, ${Math.round(topo)}px)`;
    q.el.style.setProperty('--haste', Math.max(6, y - topo - h) + 'px');
  }
}

// ---------------- folha de explicação ----------------
function abrirInfo(titulo, html, botoes = [], coluna = false) {
  abrirPainel('info');
  $('infoTitulo').textContent = titulo; $('infoTexto').innerHTML = html;
  const caixa = $('infoBotoes'); caixa.innerHTML = ''; caixa.classList.toggle('coluna', coluna);
  for (const [texto, acao] of botoes) { const b = document.createElement('button'); b.textContent = texto; b.addEventListener('click', () => acao(b)); caixa.appendChild(b); }
}
function abrirRotulo(id) {
  if (id === 'ponto') id = 'montante';
  if (gota) pararGota();
  mostrarDivisor(id === 'divisor');
  escolhido = id;
  nomes.forEach(q => q.el.setAttribute('aria-pressed', q.id === id));
  const r = ROTULOS[id];
  abrirInfo(r.nome, `<p>${r.texto}</p>`);
  mostrarPonto(id === 'montante' || id === 'jusante');
  if (rotuloPonto) $('infoTexto').innerHTML += '<p>O ponto vermelho é a referência. <strong style="color:#a34a08">Laranja: montante.</strong> <strong style="color:#6a2bb0">Roxo: jusante.</strong> Os afluentes que chegam acima do ponto também estão a montante.</p>';
}
function abrirPainel(qual) {
  painel = qual;
  $('cartaoInfo').hidden = qual !== 'info';
  $('painelChuva').hidden = qual !== 'chuva';
  $('painelCorte').hidden = qual !== 'corte';
  $('btChuva').setAttribute('aria-pressed', qual === 'chuva');
  $('btCorte').setAttribute('aria-pressed', qual === 'corte');
  if (linhaCorte) linhaCorte.visible = qual === 'corte';
  ajustarCentro();
}
function limparDestaques() {
  mostrarDivisor(false); mostrarPonto(false); pararGota(); encerrarDesafio(); encerrarQuiz();
  escolhido = null; nomes.forEach(q => q.el.removeAttribute('aria-pressed'));
}
$('infoFechar').addEventListener('click', () => { limparDestaques(); abrirPainel(null); });

// ---------------- câmera da tela (perspectiva e vista superior) ----------------
const CENTRO = new THREE.Vector3(0, 0.045, -0.005);
function areaLivre() {
  const largo = innerWidth >= 900 && innerWidth > innerHeight;
  if (largo) return { cima: 0, baixo: 0, esq: 380, dir: 420 };
  return { cima: $('topo').offsetHeight, baixo: [...$('base').children].filter(c => !c.hidden).reduce((s, c) => s + c.offsetHeight + 6, 0), esq: 0, dir: 0 };
}
let centroAtual = null;
function ajustarCentro() {
  if (modo !== 'tela') return;
  requestAnimationFrame(() => {
    const a = areaLivre();
    centroAtual = { x: (a.dir - a.esq) / 2, y: (a.baixo - a.cima) / 2, escala: Math.max(0.42, (innerHeight - a.cima - a.baixo) / innerHeight) };
  });
}
const centroSuave = { x: 0, y: 0, zoom: 1 };
function aplicarCentro(dt) {
  if (!centroAtual) return;
  const k = PARADO ? 1 : Math.min(1, dt * 6);
  const larguraUtil = innerWidth - (innerWidth >= 900 && innerWidth > innerHeight ? 800 : 0);
  // reduz a imagem quando uma folha aberta ocupa parte da tela
  const zoom = Math.min(1, Math.max(0.5, Math.min(centroAtual.escala / 0.56, larguraUtil / innerHeight / 0.62)));
  centroSuave.x += (centroAtual.x - centroSuave.x) * k;
  centroSuave.y += (centroAtual.y - centroSuave.y) * k;
  centroSuave.zoom += (zoom - centroSuave.zoom) * k;
  camera.zoom = centroSuave.zoom;
  camera.setViewOffset(innerWidth, innerHeight, centroSuave.x, centroSuave.y, innerWidth, innerHeight);
}
function distanciaBoa() {
  // afasta a câmera o bastante para a maquete caber na largura e na altura livres
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), largo = innerWidth >= 900 && innerWidth > innerHeight;
  const util = largo ? (innerWidth - 760) / innerHeight : innerWidth / innerHeight;
  return Math.max(0.165 / (t * Math.max(0.3, util)), 0.215 / (t * 0.86)) * 0.98;
}
function voarPara(alvo, direcao, distancia, imediato) {
  const pos = alvo.clone().addScaledVector(direcao.clone().normalize(), distancia);
  if (imediato || PARADO) { camera.position.copy(pos); orbita.target.copy(alvo); orbita.update(); voo = null; return; }
  voo = { t: 0, p0: camera.position.clone(), a0: orbita.target.clone(), p1: pos, a1: alvo.clone() };
}
function enquadrar(qual, imediato) {
  vista = qual;
  $('btVista').textContent = qual === 'superior' ? 'Perspectiva' : 'Vista superior';
  if (qual === 'superior') voarPara(CENTRO, new THREE.Vector3(0, 1, 0.001), distanciaBoa() * 1.02, imediato);
  else voarPara(CENTRO, new THREE.Vector3(0.38, 0.76, 0.62), distanciaBoa(), imediato);
  ajustarCentro();
}
orbita.addEventListener('start', () => { voo = null; });
$('btVista').addEventListener('click', () => enquadrar(vista === 'superior' ? 'perspectiva' : 'superior'));
addEventListener('resize', () => {
  if (modo === 'ra') return;
  if (modo === 'fixa') { renderer.setSize(innerWidth, innerHeight); nomes.forEach(q => { q.largura = 0; }); return; }
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  nomes.forEach(q => { q.largura = 0; }); if (dados) enquadrar(vista, true);
});

// ---------------- botões principais ----------------
$('btDivisor').addEventListener('click', () => {
  const ligar = !destaqueDivisor;
  limparDestaques();
  if (!ligar) return abrirPainel(null);
  mostrarDivisor(true);
  abrirInfo('Divisor de águas', `<p>${TEXTO_DIVISOR}</p>`);
  if (modo === 'tela') voarPara(CENTRO, new THREE.Vector3(-0.42, 0.88, 0.45), distanciaBoa());
});
$('btChuva').addEventListener('click', () => { const abrir = painel !== 'chuva'; limparDestaques(); abrirPainel(abrir ? 'chuva' : null); });
function escolherChuva(tipo) {
  estado.tipo = tipo;
  document.querySelectorAll('[data-chuva]').forEach(b => b.setAttribute('aria-pressed', b.dataset.chuva === tipo));
}
document.querySelectorAll('[data-chuva]').forEach(b => b.addEventListener('click', () => { escolherChuva(b.dataset.chuva); pausar(false); }));
function pausar(sim) { pausado = sim; $('btPausa').textContent = sim ? 'Continuar' : 'Pausar'; $('btPausa').setAttribute('aria-pressed', sim); }
$('btPausa').addEventListener('click', () => pausar(!pausado));

$('btCorte').addEventListener('click', () => {
  const abrir = painel !== 'corte'; limparDestaques(); abrirPainel(abrir ? 'corte' : null);
  if (abrir) {
    desenharCorte();
    if (modo === 'tela') voarPara(new THREE.Vector3(0, 0.025, 0.075), new THREE.Vector3(0.12, 0.5, 0.85), distanciaBoa() * 0.9);
  }
});
$('corteFechar').addEventListener('click', () => { abrirPainel(null); if (modo === 'tela') enquadrar('perspectiva'); });
$('corteTexto').textContent = TEXTO_CORTE;

function reiniciar() {
  limparDestaques(); abrirPainel(null); avisar('');
  estado = novoEstado(); escolherChuva('nenhuma'); pausar(false);
  $('pontoControle').value = 52; moverPonto(52);
  nomesVisiveis = true; atualizarBotaoNomes();
  aplicarAgua(); atualizarIndicadores(); desenharCorte();
  if (modo === 'tela') enquadrar('perspectiva');
}
$('btReiniciar').addEventListener('click', reiniciar);
function atualizarBotaoNomes() { $('btNomes').textContent = nomesVisiveis ? 'Esconder nomes' : 'Mostrar nomes'; $('btNomes').setAttribute('aria-pressed', nomesVisiveis); }
$('btNomes').addEventListener('click', () => { nomesVisiveis = !nomesVisiveis; atualizarBotaoNomes(); });

// ---------------- seguir a água ----------------
let bolinha, rastro;
function prepararGota() {
  bolinha = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.0092, 16, 12), new THREE.MeshBasicMaterial({ color: 0x00d8ff, transparent: true, opacity: 0.45, depthWrite: false }));
  bolinha.add(corpo, halo); bolinha.visible = false; maquete.add(bolinha);
  rastro = new THREE.Group(); maquete.add(rastro);
}
function trilha(pontos, cor) {
  const l = medir(pontos);
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.p), Math.max(20, l.p.length * 4), 0.0019, 6);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: cor, depthTest: false, transparent: true, opacity: 0.92 }));
  m.renderOrder = 3; g.setDrawRange(0, 0); rastro.add(m); return m;
}
function montarPercurso(fora) {
  if (fora) return { l: medir(dados.gotaFora), marcas: [[0, 'fora']] };
  const d = dados.gotaDentro, sobe = (lista, extra) => lista.map(p => v3(p).add(new THREE.Vector3(0, extra, 0)));
  const partes = [sobe(d.encosta, 0.002), sobe(d.afluente, 0.002), sobe(d.principal, 0.002)];
  const l = medir(partes.flat());
  const iAfl = partes[0].length, iPri = iAfl + partes[1].length;
  const fimBacia = l.p.reduce((m, p, i) => i >= iPri && p.distanceTo(v3(dados.exutorio)) < l.p[m].distanceTo(v3(dados.exutorio)) ? i : m, l.p.length - 1);
  return { l, marcas: [[0, 'encosta'], [l.d[Math.min(iAfl, l.d.length - 1)], 'afluente'], [l.d[Math.min(iPri, l.d.length - 1)], 'principal'], [l.d[fimBacia], 'saida']] };
}
function iniciarGota(fora) {
  const p = montarPercurso(fora);
  gota = { ...p, fora, s: 0, espera: 1.6, marca: -1, tubo: trilha(p.l.p, fora ? 0xff8a1f : 0x00d8ff), fim: false };
  bolinha.visible = true; naLinha(gota.l, 0, bolinha.position);
  if (!fora && modo === 'tela') voarPara(CENTRO, new THREE.Vector3(-0.1, 0.92, 0.52), distanciaBoa());
  if (fora && modo === 'tela') voarPara(CENTRO, new THREE.Vector3(-0.45, 0.82, 0.35), distanciaBoa());
}
function pararGota() {
  gota = null; if (!bolinha) return;
  bolinha.visible = false;
  for (const m of [...rastro.children]) { m.geometry.dispose(); m.material.dispose(); rastro.remove(m); }
  $('btSeguir').setAttribute('aria-pressed', false);
}
function animarGota(dt) {
  if (!gota || gota.fim) return;
  const passou = gota.marcas.filter(([s]) => gota.s >= s - 1e-4).length - 1;
  if (passou !== gota.marca) {
    gota.marca = passou;
    const chave = gota.marcas[passou][1];
    $('infoTexto').innerHTML = `<p>${GOTA[chave]}</p>`;
  }
  if (gota.espera > 0) gota.espera -= dt;
  else gota.s += dt * (gota.fora ? 0.014 : 0.026);
  naLinha(gota.l, gota.s, bolinha.position);
  bolinha.scale.setScalar(1 + 0.15 * Math.sin(relogio * 8));
  const g = gota.tubo.geometry;
  g.setDrawRange(0, Math.floor(g.index.count / 6 / 6 * Math.min(1, gota.s / gota.l.total)) * 36);
  if (gota.s >= gota.l.total) {
    gota.fim = true;
    const caixa = $('infoBotoes'); caixa.innerHTML = '';
    const botao = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.addEventListener('click', f); caixa.appendChild(b); };
    if (!gota.fora) { botao('Agora, fora do divisor', () => { gota.fim = true; caixa.innerHTML = ''; mostrarDivisor(true); iniciarGota(true); $('infoTitulo').textContent = 'Gota fora do divisor'; }); }
    else {
      $('infoTexto').innerHTML = `<p>${GOTA.fim}</p>`;
      botao('Ver de novo', () => { pararGota(); comecarSeguir(); });
    }
  }
}
function comecarSeguir() {
  limparDestaques();
  abrirInfo('Seguir a água', '');
  iniciarGota(false);
  $('btSeguir').setAttribute('aria-pressed', true);
}
$('btSeguir').addEventListener('click', () => { if (gota) { limparDestaques(); abrirPainel(null); } else comecarSeguir(); });

// ---------------- desafio ----------------
function encerrarDesafio() { desafio = null; }
function iniciarDesafio() { limparDestaques(); passoDesafio('divisor'); if (modo === 'tela') enquadrar('perspectiva'); }
function passoDesafio(etapa) {
  desafio = etapa;
  // a seta de saída entregaria a resposta da etapa 2
  pecas.Seta_de_Saida.visible = etapa !== 'exutorio';
  if (etapa === 'atraso') {
    const q = DESAFIO.atraso;
    abrirInfo('Desafio', `<p>${q.pergunta}</p>`, q.opcoes.map((t, i) => [t, b => {
      const botoes = [...$('infoBotoes').children];
      botoes.forEach((o, k) => { o.disabled = true; if (k === q.certa) o.classList.add('certa'); });
      if (i !== q.certa) b.classList.add('errada');
      $('infoTexto').innerHTML = `<p>${i === q.certa ? 'Isso mesmo. ' : 'Ainda não. '}${q.retorno}</p>`;
    }]), true);
  } else abrirInfo('Desafio', `<p>${DESAFIO[etapa].pedido}</p>`);
}
function responderToque(local) {
  const q = DESAFIO[desafio];
  let certo;
  if (desafio === 'divisor') certo = dados.divisor.some(p => Math.hypot(p[0] - local.x, p[2] - local.z) < 0.011);
  else certo = Math.hypot(dados.exutorio[0] - local.x, dados.exutorio[2] - local.z) < 0.022;
  const proximo = desafio === 'divisor' ? 'exutorio' : 'atraso';
  $('infoTexto').innerHTML = `<p>${DESAFIO[desafio].pedido}</p><p><strong>${certo ? q.certo : q.errado}</strong></p>`;
  const caixa = $('infoBotoes'); caixa.innerHTML = '';
  if (certo) { const b = document.createElement('button'); b.textContent = 'Próxima'; b.addEventListener('click', () => passoDesafio(proximo)); caixa.appendChild(b); }
}
$('btDesafio').addEventListener('click', iniciarDesafio);

// ---------------- quiz sobre a bacia e o cuidado com a água ----------------
let quiz = null;
function encerrarQuiz() { quiz = null; document.body.classList.remove('quiz'); }
function telaQuiz(titulo, html, botoes) {
  abrirInfo(titulo, html, botoes, true);
  document.body.classList.add('quiz');
  nomes.forEach(q => { q.el.hidden = true; });
  $('cartaoInfo').scrollTop = 0;
}
function perguntaQuiz() {
  const q = QUIZ[quiz.i];
  telaQuiz(`Quiz: ${quiz.i + 1} de ${QUIZ.length}`, `<p class="temaQuiz">${q.tema}</p><p><strong>${q.pergunta}</strong></p>`,
    q.opcoes.map((t, i) => [t, b => responderQuiz(i, b)]));
}
function responderQuiz(i, botao) {
  const q = QUIZ[quiz.i], certo = i === q.certa;
  if (certo) quiz.acertos++; else quiz.rever.push(q.tema);
  [...$('infoBotoes').children].forEach((o, k) => { o.disabled = true; if (k === q.certa) o.classList.add('certa'); });
  if (!certo) botao.classList.add('errada');
  $('infoTexto').insertAdjacentHTML('beforeend', `<p class="retornoQuiz"><strong>${certo ? 'Isso mesmo.' : 'Ainda não.'}</strong> ${q.retorno}</p>`);
  const seguir = document.createElement('button');
  seguir.className = 'seguir'; seguir.textContent = quiz.i + 1 < QUIZ.length ? 'Próxima pergunta' : 'Ver resultado';
  seguir.addEventListener('click', () => { quiz.i++; if (quiz.i < QUIZ.length) perguntaQuiz(); else fimQuiz(); });
  $('infoBotoes').appendChild(seguir);
  seguir.scrollIntoView({ block: 'nearest' });
}
function fimQuiz() {
  const rever = quiz.rever.length ? `<p>Para rever com o grupo: ${quiz.rever.join(', ')}.</p>` : '<p>O grupo acertou todos os temas.</p>';
  telaQuiz('Resultado do quiz', `<p><strong>${quiz.acertos} de ${QUIZ.length} respostas certas.</strong></p>${rever}<p>Conversem: que atitude vocês podem tomar para cuidar da água da bacia onde moram?</p>`,
    [['Fazer o quiz de novo', iniciarQuiz], ['Voltar à maquete', () => { limparDestaques(); abrirPainel(null); }]]);
}
function iniciarQuiz() { limparDestaques(); quiz = { i: 0, acertos: 0, rever: [] }; perguntaQuiz(); }
$('btQuiz').addEventListener('click', iniciarQuiz);

// toque na maquete (usado no desafio)
const raio = new THREE.Raycaster(), dedo = new THREE.Vector2();
function tocarMaquete() {
  const achado = raio.intersectObjects([malhaDe(pecas.Terreno), aguaRio], false)[0];
  if (achado && (desafio === 'divisor' || desafio === 'exutorio')) responderToque(maquete.worldToLocal(achado.point.clone()));
}
let inicioToque = null;
for (const el of [palco, $('palcoCartao')]) {
  el.addEventListener('pointerdown', e => { inicioToque = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => {
    if (!dados || !desafio || fixa?.calibrando || !inicioToque || Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]) > 8) return;
    const r = (modo === 'cartao' ? cartao.renderer : renderer).domElement.getBoundingClientRect();
    dedo.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    cameraAtiva.updateMatrixWorld(); maquete.updateWorldMatrix(true, true);
    raio.setFromCamera(dedo, cameraAtiva); tocarMaquete();
  });
}

// ---------------- indicadores ----------------
function atualizarIndicadores() {
  const r = estado.chuva;
  const cheias = r < 0.03 ? 0 : r < 0.5 ? 2 : 5;
  document.querySelectorAll('#indChuva .gotas i').forEach((g, i) => g.classList.toggle('cheia', i < cheias));
  $('valorChuva').textContent = { nenhuma: 'sem chuva', leve: 'leve', forte: 'forte' }[estado.tipo];
  $('reguaAgua').style.width = (4 + estado.nivelRio / 2 * 96).toFixed(1) + '%';
  const seta = estado.tendencia > 0.0015 ? ', subindo' : estado.tendencia < -0.0015 ? ', baixando' : '';
  $('valorRio').textContent = nomeDoNivel(estado.nivelRio) + seta;
  const frase = leitura(estado);
  if ($('leitura').textContent !== frase) $('leitura').textContent = frase;
}

// ---------------- corte transversal ----------------
let linhaCorte = null;
function prepararLinhaCorte() {
  const pts = dados.corte.perfil.map(p => new THREE.Vector3(p[0], p[1] + 0.0105, dados.corte.z));
  linhaCorte = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.0011, 5), new THREE.MeshBasicMaterial({ color: 0xd1123f }));
  linhaCorte.visible = false; maquete.add(linhaCorte);
}
function desenharCorte() {
  if (!dados) return;
  const c = $('corte'), g = c.getContext('2d'), W = c.width, H = c.height;
  const P = dados.corte.perfil, niveis = dados.canal.niveis, fator = dados.corte.fator;
  const x0 = P[0][0], x1 = P[P.length - 1][0], leito = Math.min(...P.map(p => p[2]));
  const yMin = leito - 0.012, yMax = leito + 0.030;
  const X = x => (x - x0) / (x1 - x0) * W, Y = y => H - (y - yMin) / (yMax - yMin) * H;
  g.clearRect(0, 0, W, H);
  // água: mesma conta usada na maquete, e só nas áreas baixas ligadas ao rio
  const h = fundura(niveis, estado.nivelRio) * fator;
  const iRio = P.reduce((m, p, i) => p[3] < P[m][3] ? i : m, 0);
  const molhado = P.map(() => false);
  for (const passo of [1, -1]) for (let i = iRio; i >= 0 && i < P.length && P[i][1] < P[i][2] + h; i += passo) molhado[i] = true;
  const primeiro = molhado.indexOf(true), ultimo = molhado.lastIndexOf(true);
  if (primeiro >= 0) {
    const a = Math.max(0, primeiro - 1), b = Math.min(P.length - 1, ultimo + 1);
    g.beginPath(); g.moveTo(X(P[a][0]), Y(P[a][2] + h));
    for (let i = a; i <= b; i++) g.lineTo(X(P[i][0]), Y(P[i][2] + h));
    for (let i = b; i >= a; i--) g.lineTo(X(P[i][0]), Y(Math.min(P[i][1], P[i][2] + h)));
    g.closePath(); g.fillStyle = '#2b8fdc'; g.fill();
  }
  // solo em camadas
  for (const [prof, cor] of [[0, '#4f7a34'], [0.0010, '#4a2f1d'], [0.0042, '#9a6236'], [0.0085, '#b98d5c'], [0.0135, '#7d766c']]) {
    g.beginPath(); g.moveTo(0, H);
    P.forEach(p => g.lineTo(X(p[0]), Math.min(H, Y(p[1] - prof))));
    g.lineTo(W, H); g.closePath(); g.fillStyle = cor; g.fill();
  }
  const topoEm = x => P.reduce((m, p) => Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m)[1];
  // plantação e casas
  g.strokeStyle = '#c9962b'; g.lineWidth = 3;
  for (let x = -0.052; x <= -0.020; x += 0.003) { const y = Y(topoEm(x)); g.beginPath(); g.moveTo(X(x), y); g.lineTo(X(x), y - 15); g.stroke(); }
  for (const x of [0.056, 0.072]) {
    const y = Y(topoEm(x)), px = X(x);
    g.fillStyle = '#f6ecd8'; g.fillRect(px - 17, y - 26, 34, 26);
    g.fillStyle = '#b73f27'; g.beginPath(); g.moveTo(px - 22, y - 26); g.lineTo(px, y - 44); g.lineTo(px + 22, y - 26); g.fill();
  }
  // as três alturas marcadas
  const leitoRio = P[iRio][2];
  g.font = 'bold 19px system-ui, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const cores = ['#0b3d75', '#8a5a00', '#a1122a'], rot = ['1 normal', '2 elevado', '3 extravasado'];
  niveis.forEach((n, k) => {
    const y = Y(leitoRio + n * fator);
    g.setLineDash([9, 6]); g.strokeStyle = cores[k]; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(-0.062), y); g.lineTo(X(0.040), y); g.stroke(); g.setLineDash([]);
    const ty = [118, 82, 46][k];
    g.beginPath(); g.moveTo(X(0.040), y); g.lineTo(X(0.040) + 22, ty); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(X(0.040) + 22, ty - 14, 150, 28);
    g.fillStyle = cores[k]; g.fillText(rot[k], X(0.040) + 28, ty);
  });
  // chuva e infiltração
  g.strokeStyle = '#3d8fd1'; g.lineWidth = 2;
  for (let i = 0; i < Math.round(estado.chuva * 55); i++) {
    const x = (i * 137.5) % W, y = ((i * 61 + relogio * 260) % 120);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 12); g.stroke();
  }
  if (estado.infiltracao > 0.02) {
    g.fillStyle = '#7fd0ff';
    for (let i = 0; i < Math.round(estado.infiltracao * 90); i++) {
      const p = P[(i * 17) % P.length], q = (relogio * 0.45 + i * 0.37) % 1;
      if (p[3] > 0.012) { g.beginPath(); g.arc(X(p[0]), Y(p[1] - 0.001 - q * 0.007), 3.2 * (1 - q * 0.5), 0, 7); g.fill(); }
    }
  }
  g.fillStyle = '#14213d'; g.fillText('Água agora: ' + nomeDoNivel(estado.nivelRio), 12, 20);
  g.fillStyle = '#fff'; g.fillText('plantação', X(-0.050), H - 18); g.fillText('solo e rocha', X(-0.008), H - 18); g.fillText('casas', X(0.058), H - 18);
  c.dataset.nivel = estado.nivelRio.toFixed(3); c.dataset.alturaAgua = (leitoRio + h).toFixed(5); c.dataset.larguraMolhada = primeiro < 0 ? 0 : (P[ultimo][0] - P[primeiro][0]).toFixed(4);
}

// ---------------- Realidade Aumentada na mesa (WebXR, Android compatível) ----------------
let reticulo, fonteHit = null, posto = false, ultimoHit = null, escalaRA = 1;
if (navigator.xr && isSecureContext) navigator.xr.isSessionSupported('immersive-ar').then(ok => { $('btRA').hidden = !ok; }).catch(() => {});
renderer.xr.enabled = true;
reticulo = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd21f }));
reticulo.matrixAutoUpdate = false; reticulo.visible = false; cena.add(reticulo);

function modoCamera(sim) {
  document.body.classList.toggle('camera', sim);
  document.querySelector('.controlesRA').hidden = !sim;
  document.querySelector('.secundarios').querySelectorAll('.ra').forEach(b => { b.style.display = sim ? 'none' : ''; });
  $('btVista').hidden = sim;
  $('btMover').hidden = modo !== 'ra';
  $('btReajustar').hidden = modo !== 'fixa';
  nomes.forEach(q => { q.largura = 0; });
}
$('btRA').addEventListener('click', async () => {
  try {
    const sessao = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'dom-overlay'], domOverlay: { root: $('interface') } });
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sessao);
    modo = 'ra'; cameraAtiva = camera; posto = false; mesa.visible = false; escalaRA = 1; modoCamera(true);
    camera.clearViewOffset(); camera.zoom = 1; orbita.enabled = false;
    const visor = await sessao.requestReferenceSpace('viewer');
    fonteHit = await sessao.requestHitTestSource({ space: visor });
    sessao.addEventListener('select', colocar);
    sessao.addEventListener('end', sairRA);
    avisar('Aponte a câmera para a carteira e mova o celular devagar. Quando o anel amarelo aparecer, toque na tela.');
  } catch (e) {
    avisar('Não consegui abrir a Realidade Aumentada neste aparelho (' + e.name + '). Use o botão "RA com a câmera" ou explore a maquete em 3D na tela.', 12000);
    renderer.xr.getSession()?.end();
  }
});
function colocar(ev) {
  if (!posto) {
    if (!ultimoHit) return;
    mesa.position.setFromMatrixPosition(ultimoHit);
    // a saída do rio fica virada para quem está com o celular
    const c = new THREE.Vector3(); renderer.xr.getCamera().getWorldPosition(c);
    mesa.rotation.set(0, Math.atan2(c.x - mesa.position.x, c.z - mesa.position.z), 0);
    mesa.scale.setScalar(escalaRA); mesa.visible = true; posto = true; reticulo.visible = false; avisar('');
  } else if (desafio) {
    const espaco = renderer.xr.getReferenceSpace(), pose = ev.frame.getPose(ev.inputSource.targetRaySpace, espaco);
    if (!pose) return;
    const m = new THREE.Matrix4().fromArray(pose.transform.matrix);
    raio.ray.origin.setFromMatrixPosition(m); raio.ray.direction.set(0, 0, -1).transformDirection(m);
    maquete.updateWorldMatrix(true, true); tocarMaquete();
  }
}
// toques nos botões não contam como toque na sala
$('interface').addEventListener('beforexrselect', e => { if (e.target.closest('button, input, .folha, #barra')) e.preventDefault(); });
function sairRA() {
  fonteHit = null; modo = 'tela'; ultimoHit = null; reticulo.visible = false;
  mesa.visible = true; mesa.position.set(0, 0, 0); mesa.rotation.set(0, 0, 0); mesa.scale.setScalar(1);
  orbita.enabled = true; modoCamera(false); avisar('');
  camera.fov = 38; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  enquadrar('perspectiva', true);
}
$('btMover').addEventListener('click', () => { posto = false; mesa.visible = false; avisar('Aponte para o novo lugar e toque na tela quando o anel aparecer.'); });
const ajustarMaquete = (giro, fator) => {
  if (modo === 'ra') { mesa.rotation.y += giro; escalaRA = Math.max(0.5, Math.min(3, escalaRA * fator)); mesa.scale.setScalar(escalaRA); }
  else if (modo === 'fixa') { if (giro) fixa.girar(1); else fixa.tamanho(fator > 1 ? 1 : -1); }
  else if (modo === 'cartao') { cartao.giro += giro; cartao.escala = Math.max(1.6, Math.min(7, cartao.escala * fator)); posicionarNoCartao(); }
};
$('btGirar').addEventListener('click', () => ajustarMaquete(Math.PI / 6, 1));
$('btMenor').addEventListener('click', () => ajustarMaquete(0, 0.85));
$('btMaior').addEventListener('click', () => ajustarMaquete(0, 1.18));
$('btSairRA').addEventListener('click', () => { if (modo === 'ra') renderer.xr.getSession()?.end(); else if (modo === 'cartao') sairCartao(); else if (modo === 'fixa') fixa.sair(); });

// ---------------- Realidade Aumentada no cartão impresso (MindAR, Android e iPhone) ----------------
let cartao = null, abrindo = false;
function explicarCamera(e) {
  const tipo = e?.name || String(e);
  if (/NotAllowed|Permission/i.test(tipo)) return 'A câmera está bloqueada. Toque no cadeado ao lado do endereço, libere a Câmera e recarregue a página.';
  if (/NotFound|Overconstrained/i.test(tipo)) return 'Não encontrei uma câmera neste aparelho.';
  if (/NotReadable|Abort/i.test(tipo)) return 'A câmera está em uso por outro aplicativo ou aba. Feche e tente de novo.';
  return 'Não consegui abrir a câmera. Abra este link no Chrome (Android) ou no Safari (iPhone), fora do WhatsApp e do Instagram.';
}
$('btCartao').addEventListener('click', async () => {
  if (abrindo || !dados) return;
  if (!isSecureContext || !navigator.mediaDevices?.getUserMedia) return avisar('A câmera só funciona em endereço seguro (https) e em um navegador de verdade. Enquanto isso, explore a maquete em 3D na tela.', 12000);
  abrindo = true; $('btCartao').disabled = true;
  avisar('Abrindo a câmera. Permita o uso quando o celular perguntar.');
  const caixa = $('palcoCartao');
  let mindar = null;
  try {
    // pede a permissão primeiro, para dar uma mensagem clara se houver problema
    const teste = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    teste.getTracks().forEach(t => t.stop());
    const { MindARThree } = await import('https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-three.prod.js');
    caixa.hidden = false; palco.hidden = true;
    mindar = new MindARThree({ container: caixa, imageTargetSrc: 'cartao/cartao.mind', uiLoading: 'no', uiScanning: 'no', uiError: 'no', filterMinCF: 0.001, filterBeta: 0.01 });
    iluminar(mindar.scene);
    const ancora = mindar.addAnchor(0);
    cartao = { mindar, renderer: mindar.renderer, ancora, achou: false, giro: 0, escala: 2.7 };
    ancora.onTargetFound = () => { cartao.achou = true; avisar(''); };
    ancora.onTargetLost = () => { cartao.achou = false; avisar('Aponte a câmera para o cartão inteiro, com boa luz e sem reflexo.'); };
    await Promise.race([mindar.start(), new Promise((_, nao) => setTimeout(() => nao(new Error('prazo')), 30000))]);
    renderer.setAnimationLoop(null);
    modo = 'cartao'; cameraAtiva = mindar.camera;
    ancora.group.add(mesa); posicionarNoCartao(); modoCamera(true);
    if (!cartao.achou) avisar('Câmera aberta. Aponte para o cartão impresso da bacia.');
    mindar.renderer.setAnimationLoop(tempo => { quadro(tempo); });
  } catch (e) {
    console.error(e);
    try { mindar?.stop(); } catch { /* a câmera nem chegou a abrir */ }
    caixa.innerHTML = ''; caixa.hidden = true; palco.hidden = false; cartao = null;
    avisar(explicarCamera(e) + ' (código: ' + (e.name || e.message) + ') A maquete continua funcionando em 3D na tela.', 15000);
  } finally { abrindo = false; $('btCartao').disabled = false; }
});
function posicionarNoCartao() {
  // o cartão é o "chão": a maquete fica em pé sobre ele
  mesa.rotation.set(Math.PI / 2, cartao.giro, 0, 'XYZ');
  mesa.scale.setScalar(cartao.escala); mesa.position.set(0, 0, 0);
}
function sairCartao() {
  const c = cartao; if (!c) return;
  c.renderer.setAnimationLoop(null);
  try { c.mindar.stop(); } catch (e) { console.warn(e); }
  cena.add(mesa); mesa.position.set(0, 0, 0); mesa.rotation.set(0, 0, 0); mesa.scale.setScalar(1);
  $('palcoCartao').innerHTML = ''; $('palcoCartao').hidden = true; palco.hidden = false;
  c.renderer.dispose(); cartao = null; modo = 'tela'; cameraAtiva = camera; modoCamera(false); avisar('');
  renderer.setAnimationLoop(quadro); enquadrar('perspectiva', true);
}

// ---------------- Realidade Aumentada com a câmera parada (Chromebook, sem cartão) ----------------
if (new URLSearchParams(location.search).get('camera') === 'simulada') await import('../ferramentas/camera-simulada.js');
fixa = ligarCameraBacia({
  renderer, camera, cena, mesa, maquete, palco, $, avisar,
  aoEntrar: () => { limparDestaques(); abrirPainel(null); voo = null; modo = 'fixa'; cameraAtiva = camera; orbita.enabled = false; camera.clearViewOffset(); camera.zoom = 1; modoCamera(true); },
  aoSair: () => { modo = 'tela'; orbita.enabled = true; modoCamera(false); camera.fov = 38; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); abrirPainel(null); enquadrar('perspectiva', true); },
});

// ---------------- laço de animação ----------------
let anterior = 0, contaTela = 0;
function quadro(tempo, frame) {
  const dt = Math.min(0.1, Math.max(0, (tempo - anterior) / 1000)); anterior = tempo;
  if (!pausado) { relogio += dt; avancar(estado, dt); }
  if (modo === 'ra' && frame && fonteHit && !posto) {
    const hit = frame.getHitTestResults(fonteHit)[0];
    const pose = hit && hit.getPose(renderer.xr.getReferenceSpace());
    reticulo.visible = !!pose;
    if (pose) { reticulo.matrix.fromArray(pose.transform.matrix); ultimoHit = reticulo.matrix; } else ultimoHit = null;
  }
  if (voo && modo === 'tela') {
    voo.t = Math.min(1, voo.t + dt / 0.9);
    const k = voo.t * voo.t * (3 - 2 * voo.t);
    camera.position.lerpVectors(voo.p0, voo.p1, k); orbita.target.lerpVectors(voo.a0, voo.a1, k);
    if (voo.t >= 1) voo = null;
  }
  if (desafio !== 'exutorio') pecas.Seta_de_Saida.visible = true;
  aplicarAgua(); animarChuva(); animarParticulas(); animarSetas();
  if (!pausado) animarGota(dt);
  const brilho = destaqueDivisor ? 0.5 + 0.5 * Math.sin(relogio * 5) : 0;
  guiaDivisor.material.opacity = 0.2 + 0.45 * brilho;
  divisorMalha.material.emissiveIntensity = 1 + 1.5 * brilho;
  contaTela += dt;
  if (contaTela > 0.12) { contaTela = 0; atualizarIndicadores(); }
  if (painel === 'corte') desenharCorte();
  if (modo === 'tela') { orbita.update(); aplicarCentro(dt); renderer.render(cena, camera); }
  else if (modo === 'ra' || modo === 'fixa') renderer.render(cena, camera);
  else cartao.renderer.render(cartao.mindar.scene, cartao.mindar.camera);
  posicionarNomes();
}

document.title = 'RA - Bacia hidrográfica (6º ano)';
console.info(CONCEITO);
// o conceito principal aparece ao abrir
setTimeout(() => { if (!painel && !desafio) abrirInfo('O que é uma bacia hidrográfica?', `<p>${CONCEITO}</p><p>Gire a maquete com o dedo e toque nos nomes. <small>${CREDITOS}</small></p>`); }, 700);
ligarChromebook({ camera, orbita, ativo: () => modo === 'tela' && !!dados, parar: () => { voo = null; }, recentrar: () => enquadrar('perspectiva'), esconder: ['#btRA', '#btCartao'] });
// usado apenas nos testes do computador
window.bacia = { renderer, passoGota: s => { for (let i = 0; i < s * 10; i++) { relogio += 0.1; animarGota(0.1); } return gota && { fim: gota.fim, fora: gota.fora, pos: bolinha.position.toArray() }; }, get estado() { return estado; }, get dados() { return dados; }, pecas, maquete, camera, orbita, avancar: s => { avancar(estado, s); aplicarAgua(); atualizarIndicadores(); desenharCorte(); } };
