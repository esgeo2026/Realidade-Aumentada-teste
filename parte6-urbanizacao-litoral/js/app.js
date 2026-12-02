import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { criarCidade } from './cidade.js';
import { ligarCameraCidade } from './camera-cidade.js';
import { ligarMesaCelular } from './mesa-celular.js';
import { ligarChromebook, modoChromebook } from './chromebook.js';
import { TEMAS, LEITURA } from './conteudo.js';

const $ = id => document.getElementById(id);
const parametros = new URLSearchParams(location.search);
const palco = $('palco');
const proporcao = () => (modoChromebook() ? 1 : Math.min(devicePixelRatio, 1.5));

let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
catch (e) { $('carregando').textContent = 'Este aparelho não conseguiu desenhar a cidade em 3D.'; throw e; }
renderer.setPixelRatio(proporcao()); renderer.setSize(innerWidth, innerHeight);
palco.append(renderer.domElement);

const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, innerWidth / innerHeight, 0.1, 100);
const ceu = new THREE.HemisphereLight(0xffffff, 0x665566, 1), sol = new THREE.DirectionalLight(0xffffff, 1);
sol.position.set(-4, 6, 3); cena.add(ceu, sol);

const cidade = criarCidade();
const mesa = new THREE.Group(); mesa.add(cidade.grupo); cena.add(mesa);

// ---------------- vista na tela ----------------
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.enableDamping = true; orbita.enablePan = false; orbita.maxPolarAngle = 1.45; orbita.minDistance = 2; orbita.maxDistance = 26;
function enquadrar() {
  camera.aspect = innerWidth / innerHeight; camera.fov = 38; camera.updateProjectionMatrix();
  const emPe = camera.aspect < 0.8;
  const d = emPe ? 12.5 / Math.max(0.45, camera.aspect) * 0.9 : 14 * Math.max(1, 1.5 / camera.aspect);
  if (emPe) orbita.target.set(-1.4, -0.4, 0.2); else orbita.target.set(-1.0, -0.35, 1.0);
  orbita.maxDistance = d * 1.8;
  camera.position.set(...(emPe ? [0.8, 0.66, 0.36] : [0.12, 0.46, 0.88])).normalize().multiplyScalar(d).add(orbita.target);
  orbita.update();
}
enquadrar();

// ---------------- dia e noite ----------------
let noiteAlvo = parametros.get('hora') === 'dia' ? 0 : 1, noite = noiteAlvo;
const cor = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
function iluminar(n) {
  ceu.color.copy(cor('#ffffff', '#b7a2ee', n)); ceu.groundColor.copy(cor('#8a8170', '#5a3a66', n)); ceu.intensity = 1.7 - 0.1 * n;
  sol.color.copy(cor('#fff4e0', '#ff8a5c', n)); sol.intensity = 1.9 - 0.7 * n;
  cidade.noite(n);
}
function textoHora() {
  const eNoite = noiteAlvo === 1;
  document.body.classList.toggle('noite', eNoite);
  $('btHora').textContent = eNoite ? 'Ver de dia' : 'Ver à noite';
  $('leitura').textContent = eNoite ? LEITURA.noite : LEITURA.dia;
}
$('btHora').addEventListener('click', () => { noiteAlvo = noiteAlvo ? 0 : 1; textoHora(); });
textoHora(); iluminar(noite);

// ---------------- pontos de observação ----------------
let mostrarNomes = true, aberto = null, conjunto = 'cidade', voo = null;
const visitados = new Set();
const nomes = Object.entries(TEMAS).flatMap(([de, lista]) => lista.map(p => ({ ...p, de }))).map(p => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'nome ' + p.de; b.textContent = p.nome;
  b.addEventListener('click', () => abrir(p, b));
  $('nomes').append(b);
  return { el: b, id: p.id, de: p.de, ponto: new THREE.Vector3(...cidade.pontos[p.id]) };
});
function abrir(p, b) {
  aberto = p.id; visitados.add(p.id); b.classList.add('visto');
  $('infoTitulo').textContent = p.titulo; $('infoTexto').textContent = p.texto; $('infoPergunta').textContent = p.pergunta;
  const lista = TEMAS[p.de];
  $('infoConta').textContent = `${lista.filter(x => visitados.has(x.id)).length} de ${lista.length} observados`;
  aproximar(p);
  $('cartaoInfo').hidden = false;
}
const fechar = () => { aberto = null; $('cartaoInfo').hidden = true; };
function aproximar(p) {
  if (modo !== 'tela') return;
  const alvo = new THREE.Vector3(...(p.mirar || cidade.pontos[p.id]));
  if (!p.mirar) alvo.y = p.id === 'predios' || p.id === 'torre' || p.id === 'favela' ? 0.9 : 0.1;
  voo = { id: p.id, alvo, distancia: p.perto };
}
function visaoGeral() { voo = null; enquadrar(); }
$('infoFechar').addEventListener('click', () => { fechar(); if (modo === 'tela') visaoGeral(); });
orbita.addEventListener('start', () => { voo = null; });
document.querySelectorAll('[data-tema]').forEach(b => b.addEventListener('click', () => {
  conjunto = b.dataset.tema;
  document.querySelectorAll('[data-tema]').forEach(o => o.setAttribute('aria-pressed', o === b));
  cidade.destacarMoto(conjunto === 'desafios'); fechar(); if (modo === 'tela') visaoGeral();
}));
$('btNomes').addEventListener('click', () => { mostrarNomes = !mostrarNomes; $('btNomes').textContent = mostrarNomes ? 'Esconder nomes' : 'Mostrar nomes'; });
let segurando = false;
$('btPonte').addEventListener('click', () => { segurando = !segurando; cidade.segurarPonte(segurando); $('btPonte').textContent = segurando ? 'Liberar a ponte' : 'Subir a ponte'; $('btPonte').setAttribute('aria-pressed', segurando); });

const projetado = new THREE.Vector3();
function posicionarNomes(visivel) {
  const naTela = [];
  for (const n of nomes) {
    if (n.id === 'inseguranca') n.ponto.set(cidade.moto.position.x, 0.3, cidade.moto.position.z);
    projetado.copy(n.ponto); cidade.grupo.localToWorld(projetado).project(camera);
    const some = !visivel || !mostrarNomes || n.de !== conjunto || projetado.z > 1 || Math.abs(projetado.x) > 1 || Math.abs(projetado.y) > 1;
    n.el.hidden = some;
    if (!some) naTela.push({ n, x: (projetado.x + 1) / 2 * innerWidth, y: (1 - projetado.y) / 2 * innerHeight });
  }
  // nomes que se cobrem sobem até haver espaço (os de baixo ficam no lugar)
  const postos = [];
  naTela.sort((p, q) => q.y - p.y);
  for (const p of naTela) {
    p.n.l ||= p.n.el.offsetWidth; p.n.a ||= p.n.el.offsetHeight;
    const l = p.n.l, a = p.n.a;
    p.x = Math.max(l / 2 + 4, Math.min(innerWidth - l / 2 - 4, p.x));
    for (let volta = 0; volta < postos.length; volta++) {
      const o = postos.find(o => Math.abs(o.x - p.x) < (o.l + l) / 2 + 4 && p.y > o.y - o.a - 4 && p.y - a < o.y + 4);
      if (!o) break;
      p.y = o.y - o.a - 5;
    }
    postos.push({ x: p.x, y: p.y, l, a });
    p.n.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -100%)`;
  }
}

// ---------------- avisos ----------------
let relogioAviso = 0;
function avisar(texto, ms = 5000) {
  const m = $('mensagem'); clearTimeout(relogioAviso);
  m.textContent = texto; m.hidden = !texto;
  if (texto && ms) relogioAviso = setTimeout(() => { m.hidden = true; }, ms);
}

// ---------------- RA com a câmera parada ----------------
let modo = 'tela';
if (parametros.get('camera') === 'simulada') await import('../ferramentas/camera-simulada.js');
function modoRA(sim, qual = 'fixa') {
  modo = sim ? qual : 'tela'; orbita.enabled = !sim; voo = null; fechar();
  document.body.classList.toggle('ra', sim);
  document.body.classList.toggle('xr', sim && qual === 'mesa');
  document.querySelector('.controlesRA').hidden = !sim;
  $('btReajustar').hidden = qual !== 'fixa';
  $('btFixar').hidden = $('btMover').hidden = true;
}
const fixa = ligarCameraCidade({
  renderer, camera, cena, mesa, base: cidade.base, palco, $, avisar, proporcao,
  aoEntrar: () => modoRA(true),
  aoSair: voltarParaTela,
});
function voltarParaTela() { modoRA(false); renderer.setSize(innerWidth, innerHeight); enquadrar(); }
const naMesa = ligarMesaCelular({
  renderer, camera, cena, mesa, base: cidade.base, $, avisar, simular: parametros.get('simular') === '1',
  aoEntrar: () => modoRA(true, 'mesa'),
  aoSair: voltarParaTela,
});
const raAtual = () => (modo === 'mesa' ? naMesa : modo === 'fixa' ? fixa : null);
$('btGirar').addEventListener('click', () => raAtual()?.girar(1));
$('btMenor').addEventListener('click', () => raAtual()?.tamanho(-1));
$('btMaior').addEventListener('click', () => raAtual()?.tamanho(1));
$('btSairRA').addEventListener('click', () => raAtual()?.sair());

ligarChromebook({ camera, orbita, ativo: () => modo === 'tela', recentrar: visaoGeral, parar: () => { voo = null; } });
addEventListener('resize', () => {
  nomes.forEach(n => { n.l = n.a = 0; });
  if (renderer.xr.isPresenting) return;
  renderer.setSize(innerWidth, innerHeight);
  if (modo === 'tela') { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
});
// ao girar o celular, a vista geral é refeita
matchMedia('(orientation: portrait)').addEventListener('change', () => { if (modo === 'tela') setTimeout(visaoGeral, 200); });

// ---------------- medição (abrir com ?medir=1) ----------------
const medir = parametros.get('medir') === '1';
let quadros = 0, desde = performance.now();
$('medida').hidden = !medir;

// ---------------- laço ----------------
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;
const relogio = new THREE.Clock(), escala = new THREE.Vector3(), passo = new THREE.Vector3();
cidade.atualizar(0);
renderer.setAnimationLoop((agoraXR, frame) => {
  const dt = Math.min(relogio.getDelta(), 0.05);
  if (noite !== noiteAlvo) { noite += Math.max(-dt * 0.8, Math.min(dt * 0.8, noiteAlvo - noite)); iluminar(noite); }
  cidade.atualizar(parado && !segurando && cidade.ponteFechada ? 0 : dt);
  if (modo === 'tela') {
    if (voo) {
      if (voo.id === 'inseguranca') voo.alvo.set(cidade.moto.position.x, 0.12, cidade.moto.position.z);
      const k = 1 - Math.exp(-dt * 4);
      passo.copy(camera.position).sub(orbita.target);
      passo.setLength(passo.length() + (voo.distancia - passo.length()) * k);
      orbita.target.lerp(voo.alvo, k); camera.position.copy(orbita.target).add(passo);
    }
    orbita.update();
  }
  if (modo === 'mesa') naMesa.quadro(frame);
  cena.updateMatrixWorld();
  cidade.escalaBrilhos(cidade.grupo.getWorldScale(escala).x);
  renderer.render(cena, camera);
  // depois de desenhar: na RA do celular a posição da câmera só é conhecida aqui
  const noAmbiente = modo === 'tela' || (modo === 'mesa' ? naMesa.visivel : fixa.visivel && !fixa.calibrando);
  posicionarNomes(noAmbiente);
  if (medir) {
    quadros++; const agora = performance.now();
    if (agora - desde > 2000) {
      $('medida').textContent = `${Math.round(quadros * 1000 / (agora - desde))} quadros por segundo, ${renderer.info.render.calls} desenhos, ${Math.round(renderer.info.render.triangles / 1000)} mil triângulos`;
      quadros = 0; desde = agora;
    }
  }
});
window.maquetePronta = true; $('carregando').hidden = true;
