// Telas, interações das oito cenas, conselho da cidade, síntese, diagnóstico local, vista 3D e RA.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TITULO, PERGUNTA_CENTRAL, AVISO_MAQUETE, ESCALAS, ETAPAS, CENAS, CARTOES_RM, REGIOES, FONTE_BARRAS, FONTE_CURVAS, PROBLEMAS, ACOES, CREDITOS_PLANO, ESQUEMA, FONTES, CREDITOS } from './conteudo.js';
import { ligarChromebook } from './chromebook.js';
import * as E from './estado.js';
import * as A from './ancora.js';
import { criarMaquete } from './maquete.js';
import { tela, regiaoNoPonto } from './arte.js';

const $ = id => document.getElementById(id);
const SIMULAR = new URLSearchParams(location.search).has('simular');
const PARADO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cena = id => CENAS.find(c => c.id === id);
const problema = id => PROBLEMAS.find(p => p.id === id);
const acao = id => ACOES.find(a => a.id === id);

let armazem; try { armazem = window.localStorage; } catch { armazem = null; }
armazem ??= { d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } };
let p = E.ler(armazem, CENAS);
let guardou = true;
function salvar() { const ok = E.guardar(armazem, p); if (!ok && guardou) avisar('Não consegui guardar o progresso neste navegador. Não feche a página.', 8000); guardou = ok; }

// ---------------- estado só da tela ----------------
const ancora = A.novaAncora('carteira');
let ambiente = 'inicio';
let verCena = null;        // índice de uma cena concluída que está sendo revista
let passo = 'observar';    // observar, responder, retorno
let ultimaResposta = null; // retorno do último erro ou acerto
let erradas = new Set(), pista = null, pausado = false, evolucao = null;
let ui = {};
const noFim = () => p.cena >= CENAS.length;
const indice = () => verCena ?? Math.min(p.cena, CENAS.length - 1);
const atual = () => CENAS[indice()];
const revendo = () => verCena !== null;
const faseFinal = () => !noFim() || revendo() ? null : !p.sintese.ok ? 'sintese' : !p.local.ok ? 'local' : 'fim';

function uiNova() {
  const id = atual().id, feita = t => E.tarefaFeita(p, id, t) || (revendo() && true);
  ui = { ano: 1950, modo: 'milhoes', vistos: new Set(['m1950']), regioes: [], explorou: new Set(), rodovias: false,
    colheitadeira: id === 'c2' && feita('colheitadeira'), terras: id === 'c2' && feita('terras'), familia: id === 'c2' && feita('familia'), fabrica: feita('fabrica'),
    mancha: false, fluxos: id === 'c4' && feita('fluxos'), limites: true, camada: '', morador: false, rota: id === 'c6' ? 'esg1' : '', movida: id === 'c7' && feita('mover'), cartoes: false, texto: '', marcado: null };
}

// ---------------- o que a maquete mostra agora ----------------
function nivelDaMaquete() {
  const id = atual().id, feita = t => revendo() || E.tarefaFeita(p, id, t);
  if (id === 'c1') return ['milhoes', 'p1960', 'p1970'].some(feita) ? 1 : 0;
  if (id === 'c2') return feita('fabrica') ? 2 : 1;
  if (id === 'c4') return feita('crescer') ? 4 : 3;
  return atual().nivel;
}
function vistaAtual() {
  const id = atual().id, fim = faseFinal();
  if (evolucao !== null) return { escala: 'rede', cena: 'evolucao', nivel: evolucao, flags: { limites: true } };
  if (fim) return { escala: 'rede', cena: 'final', nivel: 5, flags: { limites: true, fluxos: true, fabricaMovida: true, acoes: p.plano.acoes } };
  const flags = { colheitadeira: ui.colheitadeira, terras: ui.terras, familia: ui.familia, mancha: ui.mancha, fluxos: ui.fluxos, limites: ui.limites, camada: ui.camada, morador: ui.morador, fabricaMovida: ui.movida, rodovias: ui.rodovias, rota: ui.rota, regioes: ui.regioes, barras: { ano: ui.ano, modo: ui.modo }, acoes: id === 'c8' ? p.plano.acoes : {} };
  flags.quadro = id === 'c1' ? 'barras' : id === 'c3' ? 'regioes' : id === 'c6' ? 'corte' : '';
  if (pista) Object.assign(flags, pista.flags);
  return { escala: atual().escala, cena: id, nivel: nivelDaMaquete(), flags };
}

// ---------------- cena 3D ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
$('palco').appendChild(renderer.domElement);
const cena3d = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.01, 40);
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.enableDamping = true; orbita.maxPolarAngle = 1.46; orbita.minDistance = 0.1; orbita.maxDistance = 9;
const quadros = { barras: tela(720, 700), regioes: tela(720, 1000), corte: tela(920, 480) };
quadros.barras.setAttribute('role', 'img'); quadros.regioes.setAttribute('role', 'img'); quadros.corte.setAttribute('role', 'img');
const maquete = criarMaquete(quadros);
cena3d.add(maquete.grupo);
const mesaSimulada = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7d6a55' }));
mesaSimulada.position.y = -0.08; mesaSimulada.visible = false; cena3d.add(mesaSimulada);

function aplicarVista() {
  const v = vistaAtual();
  maquete.set(v);
  const final = faseFinal();
  $('chipEscala').textContent = v.flags.quadro === 'corte' ? 'Escala: bairro, com corte do subsolo' : ESCALAS[v.escala];
  $('chipAviso').textContent = v.flags.quadro === 'barras' || v.flags.quadro === 'regioes' ? 'Painel: dados históricos. Maquete: fictícia' : AVISO_MAQUETE;
  $('chipCena').textContent = evolucao !== null ? 'Evolução da cidade' : final ? 'Maquete completa' : `Cena ${indice() + 1} de ${CENAS.length}${revendo() ? ' (revisão)' : ''}`;
}

function aplicarAncora() {
  const m = maquete.grupo, naSala = ambiente === 'ra' || ambiente === 'sim';
  m.scale.setScalar(A.comprimento(ancora));
  if (naSala) {
    m.position.fromArray(ancora.posicao); m.position.y += 0.036 * A.comprimento(ancora); m.rotation.set(0, A.anguloTotal(ancora), 0);
    const emPrevia = ancora.fase === 'previa' || (ancora.fase === 'perdida' && ancora.antesDaPerda === 'previa');
    m.visible = ancora.fase !== 'procurando' && ancora.fase !== 'perdida';
    maquete.previa.visible = emPrevia; maquete.conteudo.visible = !emPrevia;
  } else { m.position.set(0, 0, 0); m.rotation.set(0, ancora.giro * Math.PI / 180, 0); m.visible = true; maquete.previa.visible = false; maquete.conteudo.visible = true; }
  $('valorAjuste').textContent = `${A.textoTamanho(ancora)} · ${ancora.giro}°`;
}

let voo = null;
function voarPara(alvo, pos, ja) {
  if (ja || PARADO) { camera.position.copy(pos); orbita.target.copy(alvo); orbita.update(); voo = null; return; }
  voo = { t: 0, a0: orbita.target.clone(), p0: camera.position.clone(), a1: alvo, p1: pos };
}
orbita.addEventListener('start', () => { voo = null; });
const largo = () => innerWidth >= 900 && innerWidth > innerHeight;
function alturaDaFolha() { return $('folha').hidden || largo() ? 0 : $('folha').offsetHeight; }
function enquadrar(ja) {
  if (ambiente !== 'tela') return;
  const v = vistaAtual(), L = A.TAMANHOS[ancora.modo].base;
  // alvo, largura que precisa caber, altura que precisa caber e direção do olhar
  let alvo = [0, 0.02, 0.02], lw = 0.98, lh = 0.46, dir = [0, 0.82, 0.62];
  if (v.flags.quadro === 'barras') { alvo = [0, 0.2, -0.05]; lw = 0.52; lh = 0.62; dir = [0, 0.34, 1]; }
  else if (v.flags.quadro === 'regioes') { alvo = [0, 0.33, -0.18]; lw = 0.5; lh = 0.76; dir = [0, 0.18, 1]; }
  else if (v.flags.quadro === 'corte') { alvo = [0, 0.2, -0.2]; lw = 0.88; lh = 0.5; dir = [0, 0.28, 1]; }
  else if (v.cena === 'c2') { alvo = [-0.27, 0.03, 0.05]; lw = 0.52; lh = 0.42; }
  else if (v.cena === 'c4') { alvo = [0.03, 0.02, 0.09]; lw = 0.62; lh = 0.4; }
  else if (v.cena === 'c7') { alvo = [0.08, 0.03, -0.03]; lw = 0.74; lh = 0.5; }
  else if (v.escala === 'bairro') { alvo = [0, 0.02, 0.01]; lw = 0.94; }
  // em tela alta, olha mais de cima para a maquete ocupar melhor a altura
  if (!v.flags.quadro && innerHeight > innerWidth && dir[2] === 0.62) dir = [0, 1, 0.55];
  if (pista?.deCima) { dir = [0, 1, 0.04]; }
  if (largo()) { lw *= 1.3; lh *= 1.15; }
  const livreH = largo() ? 0.78 : Math.max(0.26, (innerHeight - $('topo').offsetHeight - alturaDaFolha() - $('barra').offsetHeight - 14) / innerHeight);
  const livreW = largo() ? (innerWidth - 470) / innerHeight : innerWidth / innerHeight;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(lw / 2 / (t * livreW), lh / 2 / (t * livreH)) * L;
  maquete.grupo.updateMatrixWorld();
  const a = maquete.grupo.localToWorld(new THREE.Vector3(...alvo));
  voarPara(a, a.clone().addScaledVector(new THREE.Vector3(...dir).normalize(), d), ja);
}
function centrarImagem() {
  if (ambiente === 'ra') return;
  if (ambiente === 'sim') return camera.clearViewOffset();
  const topo = $('topo').offsetHeight, baixo = alturaDaFolha() + $('barra').offsetHeight + 10;
  camera.setViewOffset(innerWidth, innerHeight, largo() ? 235 : 0, largo() ? 0 : (baixo - topo) / 2, innerWidth, innerHeight);
}
let chaveEnquadre = '';
function acomodar(forcar) {
  requestAnimationFrame(() => {
    centrarImagem();
    const v = vistaAtual(), chave = [v.cena, v.escala, v.flags.quadro, pista?.deCima, alturaDaFolha() > 0, Math.round(alturaDaFolha() / 90)].join();
    if (forcar || chave !== chaveEnquadre) { chaveEnquadre = chave; enquadrar(false); }
  });
}
addEventListener('resize', () => {
  if (ambiente === 'ra') return;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); acomodar(true);
});

// ---------------- pequenos construtores de tela ----------------
function el(tag, props = {}, ...filhos) { const n = Object.assign(document.createElement(tag), props); n.append(...filhos.flat().filter(f => f !== null && f !== undefined && f !== false)); return n; }
const botao = (texto, onclick, classe = '', extra = {}) => el('button', { type: 'button', textContent: texto, onclick, className: classe, ...extra });
const par = (texto, classe = '') => el('p', { textContent: texto, className: classe });
const linha = (...b) => el('div', { className: 'linha' }, ...b);
const alternavel = (texto, ligado, onclick) => { const b = botao(texto, onclick); b.setAttribute('aria-pressed', ligado ? 'true' : 'false'); return b; };

const podeFalar = 'speechSynthesis' in window;
const calar = () => { if (podeFalar) speechSynthesis.cancel(); };
function narracao(texto) {
  const d = el('details', { className: 'narracao' }, el('summary', { textContent: 'Narração e transcrição' }), par(texto));
  if (podeFalar) {
    const b = botao('Ouvir', () => {
      if (speechSynthesis.speaking) { calar(); b.textContent = 'Ouvir'; return; }
      const f = new SpeechSynthesisUtterance(texto); f.lang = 'pt-BR'; f.rate = 0.95; f.onend = f.onerror = () => { b.textContent = 'Ouvir'; };
      speechSynthesis.speak(f); b.textContent = 'Parar narração';
    });
    d.append(b);
  }
  return d;
}
const legenda = itens => el('ul', { className: 'legenda', ariaLabel: 'Legenda' }, itens.map(i => { const s = el('span', { className: 'amostra ' + i.forma }); s.style.setProperty('--c', i.cor); return el('li', {}, s, i.texto); }));

function tarefa(id, mais = {}) {
  const c = atual().id;
  if (revendo() || E.tarefaFeita(p, c, id)) return;
  const antes = nivelDaMaquete();
  E.marcarTarefa(p, c, id); salvar(); Object.assign(ui, mais);
  if (nivelDaMaquete() !== antes) aplicarVista();
}
function redesenhar(manter = true) { const y = $('corpo').scrollTop; aplicarVista(); desenhar(); if (manter) $('corpo').scrollTop = y; acomodar(false); }

// ---------------- interações de cada cena ----------------
function tocar(id) {
  const c = atual().id;
  if (c === 'c2' && ['colheitadeira', 'terras', 'fabrica', 'familia'].includes(id)) {
    if (id === 'familia') ui.familia = true; else if (id !== 'fabrica') ui[id] = true; else ui.fabrica = true;
    ui.texto = atual().textos[id]; tarefa(id);
  } else if (c === 'c7' && ['terreno', 'rodovia', 'incentivo'].includes(id)) {
    ui.texto = atual().textos[id]; tarefa(id);
  } else if (c === 'c5' && problema(id)) {
    const i = p.problemas5.indexOf(id);
    if (!revendo()) { if (i >= 0) p.problemas5.splice(i, 1); else p.problemas5.push(id); }
    ui.texto = problema(id).nome + ': ' + problema(id).evidencia;
    if (p.problemas5.length >= 3) tarefa('tres'); salvar();
  } else if (c === 'c8' && problema(id)) verEvidencia(id);
  else return;
  redesenhar();
}
function verEvidencia(id) {
  const pr = problema(id);
  ui.camada = pr.camada; ui.marcado = id; ui.texto = pr.nome + ': ' + pr.evidencia;
  if (!p.plano.vistos.includes(id)) { p.plano.vistos.push(id); salvar(); }
  aviso3d(pr.nome, pr.evidencia);
}

const CONTROLES = {
  c1(q) {
    const ver = (ano, modo) => {
      ui.ano = ano; ui.modo = modo; ui.vistos.add((modo === 'milhoes' ? 'm' : 'p') + ano);
      if (modo === 'milhoes' && ui.vistos.has('m1950') && ui.vistos.has('m2010')) tarefa('milhoes');
      if (modo === 'porcento' && (ano === 1960 || ano === 1970)) tarefa('p' + ano);
      redesenhar();
    };
    q.append(linha(alternavel('Milhões de habitantes', ui.modo === 'milhoes', () => ver([1950, 2010].includes(ui.ano) ? ui.ano : 1950, 'milhoes')), alternavel('Porcentagem', ui.modo === 'porcento', () => ver(ui.ano, 'porcento'))));
    q.append(linha(...(ui.modo === 'milhoes' ? [1950, 2010] : [1950, 1960, 1970, 2010]).map(a => alternavel(String(a), ui.ano === a, () => ver(a, ui.modo)))));
    quadros.barras.ariaLabel = `Duas barras de ${ui.ano}, população urbana e rural. Fonte: ${FONTE_BARRAS}`;
    q.append(quadros.barras);
  },
  c2(q) {
    q.append(linha(alternavel('Colheitadeira', ui.colheitadeira, () => tocar('colheitadeira')), alternavel('Mapa das propriedades', ui.terras, () => tocar('terras')), alternavel('Abrir a fábrica', ui.fabrica, () => tocar('fabrica')), alternavel('Seguir a família', ui.familia, () => tocar('familia'))));
    if (ui.texto) q.append(par(ui.texto, 'destaque'));
  },
  c3(q) {
    const escolher = id => {
      const i = ui.regioes.indexOf(id);
      if (i >= 0) ui.regioes.splice(i, 1); else { ui.regioes.push(id); if (ui.regioes.length > 2) ui.regioes.shift(); ui.explorou.add(id); ui.texto = REGIOES[id].nome + ': ' + REGIOES[id].texto; }
      if (ui.regioes.includes('co')) ui.rodovias = true;
      for (const r of ['se', 'su', 'co']) if (ui.explorou.has(r)) tarefa(r);
      if (ui.explorou.has('no') && ui.explorou.has('ne')) tarefa('nn');
      if (ui.regioes.includes('se') && ui.regioes.includes('co')) tarefa('cruzar');
      redesenhar();
    };
    q.append(par('Toque numa região no mapa ou use os botões. Ficam até duas curvas por vez.', 'nota'));
    q.append(linha(...Object.entries(REGIOES).map(([id, r]) => alternavel(r.nome, ui.regioes.includes(id), () => escolher(id)))));
    q.append(linha(alternavel('Brasília e rodovias', ui.rodovias, () => { ui.rodovias = !ui.rodovias; redesenhar(); })));
    if (ui.texto) q.append(par(ui.texto, 'destaque'));
    quadros.regioes.ariaLabel = 'Mapa esquemático das cinco regiões e gráfico da população urbana. ' + ui.regioes.map(r => `${REGIOES[r].nome}: ${REGIOES[r].valores.join(', ')} por cento`).join('. ') + '. ' + FONTE_CURVAS;
    quadros.regioes.onclick = ev => { const b = quadros.regioes.getBoundingClientRect(); const id = regiaoNoPonto((ev.clientX - b.left) / b.width * 720, (ev.clientY - b.top) / b.height * 1000); if (id) escolher(id); };
    q.append(quadros.regioes);
  },
  c4(q) {
    const camadaB = (chave, texto, id) => alternavel(texto, ui[chave], () => { ui[chave] = !ui[chave]; tarefa(id); redesenhar(); });
    q.append(linha(botao('Fazer os bairros crescerem', () => { const ja = revendo() || E.tarefaFeita(p, 'c4', 'crescer'); tarefa('crescer'); redesenhar(); if (ja) maquete.repetir(); }, 'principal')));
    q.append(par('Três camadas independentes:', 'nota'), linha(camadaB('mancha', 'Mancha urbana', 'mancha'), camadaB('fluxos', 'Fluxos', 'fluxos'), camadaB('limites', 'Limites', 'limites')));
    q.append(linha(alternavel('Cartões: conceitos e datas', ui.cartoes, () => { ui.cartoes = !ui.cartoes; tarefa('cartoes'); redesenhar(); })));
    if (ui.cartoes) q.append(el('div', { className: 'cartoes' }, CARTOES_RM.map(k => el('article', {}, el('h4', { textContent: k.titulo }), par(k.texto)))));
  },
  c5(q) {
    const abrir = (id, texto) => alternavel(texto, ui.camada === id, () => { ui.camada = ui.camada === id ? '' : id; tarefa(id); redesenhar(); });
    q.append(linha(abrir('moradia', 'Camada Moradia'), abrir('mobilidade', 'Camada Mobilidade'), abrir('servicos', 'Camada Serviços')));
    const textos = { moradia: 'Anéis rosa: moradias precárias no Alto da Pedra. Anéis verdes: moradias adequadas no Jardim das Flores.', mobilidade: 'Jardim das Flores: três ônibus em circulação e três pontos. Alto da Pedra: um ponto distante e um ônibus que passa poucas vezes.', servicos: 'Escola, unidade de saúde, rede de esgoto e tratamento aparecem no Jardim das Flores. No Alto da Pedra há esgoto a céu aberto e lixo acumulado.' };
    if (ui.camada) q.append(par(textos[ui.camada], 'destaque'));
    q.append(linha(botao('Acompanhar um morador até a escola', () => { const ja = ui.morador; ui.morador = true; tarefa('morador'); redesenhar(); if (ja) maquete.repetir(); })));
    if (ui.morador) q.append(par('O morador sai do Alto da Pedra, atravessa a avenida e anda até a escola, no outro bairro.', 'nota'));
    q.append(el('h4', { textContent: `Marquem três problemas (${p.problemas5.length} marcados)` }));
    q.append(el('div', { className: 'opcoes' }, PROBLEMAS.map(pr => alternavel(pr.nome, p.problemas5.includes(pr.id), () => tocar(pr.id)))));
    if (ui.texto) q.append(par(ui.texto, 'destaque'));
  },
  c6(q) {
    const rota = (id, texto) => alternavel(texto, ui.rota === id, () => { ui.rota = id; ui.texto = atual().textos[id]; tarefa(id); redesenhar(); maquete.repetir(); });
    q.append(par('Esgoto', 'rot'), linha(rota('esg1', '1. Sem tratamento'), rota('esg2', '2. Com tratamento')), par('Resíduos sólidos', 'rot'), linha(rota('lixao', '3. Até o lixão'), rota('aterro', '4. Triagem e aterro')));
    quadros.corte.ariaLabel = 'Corte do subsolo. ' + atual().textos[ui.rota || 'esg1'];
    q.append(quadros.corte, par(ui.texto || atual().textos[ui.rota || 'esg1'], 'destaque'));
  },
  c7(q) {
    const fator = (id, texto) => alternavel(texto, revendo() || E.tarefaFeita(p, 'c7', id), () => tocar(id));
    q.append(linha(fator('terreno', 'Terreno'), fator('rodovia', 'Rodovia'), fator('incentivo', 'Incentivo fiscal')));
    const tres = revendo() || ['terreno', 'rodovia', 'incentivo'].every(t => E.tarefaFeita(p, 'c7', t));
    const b = botao(ui.movida ? 'Repetir a mudança da fábrica' : 'Mudar a fábrica para a cidade média', () => { const ja = ui.movida; ui.movida = true; ui.texto = atual().textos.mover; tarefa('mover'); redesenhar(); if (ja) maquete.repetir(); }, 'principal');
    b.disabled = !tres;
    q.append(linha(b));
    if (!tres) q.append(par('Comparem os três fatores para liberar a mudança.', 'nota'));
    if (ui.texto) q.append(par(ui.texto, 'destaque'));
  },
};

// ---------------- conselho da cidade ----------------
function desenharConselho(q) {
  const pl = p.plano, gasto = E.custoPlano(p, ACOES), travado = revendo() || p.concluidas.includes('c8');
  const mexeu = () => { salvar(); redesenhar(); };
  q.append(el('div', { className: 'creditos', role: 'status' }, el('strong', { textContent: `Créditos: ${CREDITOS_PLANO - gasto} de ${CREDITOS_PLANO} disponíveis` }), el('span', { className: 'fichas' }, Array.from({ length: CREDITOS_PLANO }, (_, i) => el('i', { className: i < gasto ? 'gasta' : '' })))));
  for (const a of ACOES) {
    const onde = pl.acoes[a.id];
    const cartao = el('article', { className: 'acao' + (onde ? ' posta' : '') }, el('h4', { textContent: `${a.nome} (custo ${a.custo})` }));
    cartao.append(linha(...a.locais.map(l => {
      const b = alternavel(l.nome, onde === l.id, () => { if (E.posicionarAcao(p, ACOES, CREDITOS_PLANO, a.id, l.id)) { ui.camada = problema(a.problema).camada; aviso3d(a.nome, l.efeito); mexeu(); } });
      b.disabled = travado || (!onde && gasto + a.custo > CREDITOS_PLANO);
      b.dataset.acao = a.id; b.dataset.local = l.id;
      return b;
    })));
    if (onde) { cartao.append(par(a.locais.find(l => l.id === onde).efeito, 'destaque')); if (!travado) cartao.append(botao('Retirar esta ação', () => { E.retirarAcao(p, a.id); mexeu(); })); }
    q.append(cartao);
  }
  const sobra = E.problemasSemAcao(p, ACOES, PROBLEMAS);
  q.append(el('h4', { textContent: 'Ainda precisam de intervenção' }), el('ul', {}, sobra.map(s => el('li', { textContent: s.nome }))));

  q.append(el('h3', { textContent: 'Desafio de conclusão' }), par('Escolham três problemas visíveis. Indiquem quais ações fariam primeiro, onde seriam aplicadas e quem se beneficiaria. Qual problema precisaria ficar para uma próxima etapa e por quê?', 'pergunta'));
  q.append(par('1. Escolham três problemas. Vejam a evidência de cada um na maquete.', 'rot'));
  for (const pr of PROBLEMAS) {
    const escolhido = pl.tres.includes(pr.id);
    const bEsc = alternavel(pr.nome, escolhido, () => { if (escolhido) { pl.tres = pl.tres.filter(x => x !== pr.id); delete pl.ligacoes[pr.id]; if (pl.pendencia === pr.id) pl.pendencia = ''; } else if (pl.tres.length < 3) pl.tres.push(pr.id); else return avisar('Já há três problemas escolhidos. Retirem um para trocar.', 4000); pl.ok = false; mexeu(); });
    const bVer = botao(pl.vistos.includes(pr.id) ? 'Evidência vista' : 'Ver na maquete', () => { verEvidencia(pr.id); redesenhar(); });
    bEsc.dataset.escolher = pr.id; bVer.dataset.ver = pr.id; bEsc.disabled = travado;
    q.append(el('div', { className: 'escolha' }, bEsc, bVer));
  }
  if (pl.tres.length) {
    q.append(par('2. Para cada problema, qual ação responde a ele?', 'rot'));
    for (const id of pl.tres) {
      const sel = el('select', { disabled: travado, onchange: ev => { pl.ligacoes[id] = ev.target.value; if (!ev.target.value) delete pl.ligacoes[id]; if (ev.target.value !== 'depois' && pl.pendencia === id) pl.pendencia = ''; pl.ok = false; mexeu(); } });
      sel.dataset.ligar = id;
      sel.append(el('option', { value: '', textContent: 'Escolham...' }), ...Object.keys(pl.acoes).map(a => el('option', { value: a, textContent: acao(a).nome })), el('option', { value: 'depois', textContent: 'Fica para uma próxima etapa' }));
      sel.value = pl.ligacoes[id] || '';
      q.append(el('label', {}, problema(id).nome, sel));
    }
  }
  const campoSel = (rotulo, chave, opcoes) => { const s = el('select', { disabled: travado, onchange: ev => { pl[chave] = ev.target.value; pl.ok = false; mexeu(); } }); s.dataset.campo = chave; s.append(el('option', { value: '', textContent: 'Escolham...' }), ...opcoes.map(([v, t]) => el('option', { value: v, textContent: t }))); s.value = pl[chave] || ''; return el('label', {}, rotulo, s); };
  q.append(par('3. Prioridade e pendência', 'rot'));
  q.append(campoSel('Ação que fariam primeiro', 'primeira', Object.keys(pl.acoes).map(a => [a, acao(a).nome])));
  q.append(campoSel('Pendência que vão explicar', 'pendencia', pl.tres.filter(id => pl.ligacoes[id] === 'depois').map(id => [id, problema(id).nome])));
  const area = (rotulo, chave) => { const t = el('textarea', { rows: 3, value: pl[chave], disabled: travado, maxLength: 600, oninput: ev => { pl[chave] = ev.target.value; salvar(); } }); t.dataset.campo = chave; return el('label', {}, rotulo, t); };
  q.append(area('Por que essa ação vem primeiro, e quem se beneficia?', 'justPrioridade'), area('Por que a pendência pode ficar para depois?', 'justPendencia'));
  const oral = el('input', { type: 'checkbox', checked: pl.oral, disabled: travado, onchange: ev => { pl.oral = ev.target.checked; salvar(); } }); oral.dataset.campo = 'oral';
  q.append(el('label', { className: 'marcar' }, oral, 'Justificamos oralmente ao grupo e ao professor.'));
  q.append(par('O programa confere a coerência do plano. A qualidade da justificativa é discutida pelo grupo e pelo professor.', 'nota'));
  if (!travado) {
    const resultado = el('div', { id: 'resultadoPlano' });
    q.append(linha(botao('Conferir o plano', () => {
      const r = E.avaliarPlano(p, ACOES, CREDITOS_PLANO);
      if (r.ok) { pl.ok = true; salvar(); passo = 'retorno'; redesenhar(false); }
      else { resultado.innerHTML = ''; resultado.append(el('div', { className: 'aviso-erro' }, el('strong', { textContent: 'Ainda falta:' }), el('ul', {}, r.faltas.map(f => el('li', { textContent: f }))))); resultado.scrollIntoView({ block: 'nearest' }); }
    }, 'principal')), resultado);
  }
}
function retornoDoPlano() {
  const efeitos = Object.entries(p.plano.acoes).map(([a, l]) => acao(a).locais.find(x => x.id === l).efeito);
  const pend = problema(p.plano.pendencia);
  return efeitos.join(' ') + (pend ? ` O problema "${pend.nome.toLowerCase()}" continua e pode orientar a próxima decisão.` : '');
}

// ---------------- folha principal ----------------
function desenhar() {
  const q = $('corpo'), titulo = t => { $('tituloFolha').textContent = t; };
  q.innerHTML = '';
  const fim = faseFinal();
  if (evolucao !== null) { desenharEvolucao(q, titulo); return; }
  if (fim === 'sintese') return desenharSintese(q, titulo);
  if (fim === 'local') return desenharLocal(q, titulo);
  if (fim === 'fim') { titulo('Experiência concluída'); q.append(par('Gire a maquete completa e apresentem o plano do grupo.'), linha(botao('Mostrar o plano final', abrirFinal, 'principal'), botao('Rever a evolução', abrirEvolucao))); return; }
  const c = atual();
  titulo(`${indice() + 1}. ${c.titulo}`);
  if (revendo()) q.append(linha(botao('Voltar à cena atual', () => irParaCena(null), 'principal')));

  if (passo === 'observar' || revendo()) {
    q.append(el('p', { className: 'etapa', textContent: 'Observar e manipular' }), par(c.observar, 'observe'));
    if (c.desafio) { q.append(narracao(c.narracao), legenda(c.legenda)); desenharConselho(q); return; }
    if (!revendo()) q.append(el('ul', { className: 'tarefas' }, c.tarefas.map(t => el('li', { className: E.tarefaFeita(p, c.id, t.id) ? 'feita' : '' }, (E.tarefaFeita(p, c.id, t.id) ? '✔ ' : '○ ') + t.texto))));
    CONTROLES[c.id](q);
    q.append(legenda(c.legenda), narracao(c.narracao));
    if (indice() === 0 && !revendo()) q.append(el('details', {}, el('summary', { textContent: 'Pergunta que conduz a aula' }), par(PERGUNTA_CENTRAL)));
    if (revendo()) for (const per of c.perguntas) q.append(el('div', { className: 'gabarito' }, par(per.texto, 'pergunta'), par('Gabarito: ' + per.opcoes[0].t, 'certa'), par(per.retorno)));
    else {
      const per = E.perguntaAtual(p, c);
      const b = per ? botao('Responder', () => { passo = 'responder'; ultimaResposta = null; redesenhar(false); }, 'principal') : botao('Ver o retorno', () => { passo = 'retorno'; redesenhar(false); }, 'principal');
      b.id = 'btResponder'; b.disabled = !E.podeResponder(p, c);
      q.append(el('div', { className: b.disabled ? '' : 'fixo' }, linha(b), b.disabled ? par('Façam as ações marcadas com ○ para liberar.', 'nota') : null));
    }
  } else if (passo === 'responder') {
    const per = E.perguntaAtual(p, c), reg = E.registro(p, per.id), alvo = reg.retomada ? per.retomada : per;
    q.append(el('p', { className: 'etapa', textContent: reg.retomada ? 'Retomada: compare de novo' : 'Responder' + (c.perguntas.length > 1 ? ` (${c.perguntas.indexOf(per) + 1} de ${c.perguntas.length})` : '') }));
    if (reg.retomada) q.append(el('div', { className: 'comparacao' }, per.retomada.comparacao.map(t => par(t))));
    const texto = reg.retomada ? per.retomada.pergunta : per.texto;
    q.append(par(texto, 'pergunta'));
    if (ultimaResposta && !ultimaResposta.certo) q.append(par('Ainda não. ' + ultimaResposta.texto, 'aviso-erro'));
    const n = alvo.opcoes.length, giro = (indice() + c.perguntas.indexOf(per) + 1) % n;
    q.append(el('div', { className: 'opcoes' }, alvo.opcoes.map((_, k) => (k + giro) % n).map(i => {
      const b = botao(alvo.opcoes[i].t, () => responder(i)); b.dataset.opcao = i;
      if (erradas.has(per.id + (reg.retomada ? 'r' : 'p') + i)) { b.disabled = true; b.classList.add('errada'); }
      return b;
    })));
    q.append(linha(botao('Ver pista', () => abrirPista(per)), botao('Voltar à observação', () => { passo = 'observar'; redesenhar(false); })));
  } else if (passo === 'retorno') {
    q.append(el('p', { className: 'etapa', textContent: 'Receber retorno' }));
    if (c.desafio) q.append(par('Plano coerente com as evidências.', 'certa'), par(retornoDoPlano(), 'destaque'), par('Agora expliquem oralmente a prioridade e a pendência. O professor e o grupo discutem a justificativa: planos diferentes podem ser bons.'));
    else {
      const feitas = c.perguntas.filter(x => E.registro(p, x.id).certa), per = feitas[feitas.length - 1];
      q.append(par(per.texto, 'pergunta'), par('Gabarito: ' + per.opcoes[0].t, 'certa'), par(per.retorno));
      if (c.id === 'c5') q.append(el('h4', { textContent: 'Três evidências na maquete' }), el('ul', {}, ['moradia', 'onibus', 'esgoto'].map(id => el('li', { textContent: problema(id).nome + ': ' + problema(id).evidencia }))));
    }
    const proxima = E.perguntaAtual(p, c);
    const b = !c.desafio && proxima ? botao('Próxima pergunta', () => { passo = 'responder'; ultimaResposta = null; redesenhar(false); }, 'principal')
      : botao(c.desafio ? 'Concluir e montar o esquema' : 'Avançar', () => { if (E.avancar(p, CENAS)) { salvar(); passo = 'observar'; ultimaResposta = null; erradas = new Set(); uiNova(); fecharBalao(); redesenhar(false); acomodar(true); } }, 'principal');
    b.id = 'btAvancar';
    q.append(linha(botao('Rever a maquete', () => recolher(true)), b));
  }
}
function responder(i) {
  const c = atual(), per = E.perguntaAtual(p, c), retomada = E.registro(p, per.id).retomada;
  const r = E.responder(p, CENAS, c.id, i);
  if (!r) return;
  salvar(); ultimaResposta = r;
  if (r.certo) { passo = 'retorno'; if (c.id === 'c5') { ui.camada = 'servicos'; } redesenhar(false); return; }
  erradas.add(per.id + (retomada ? 'r' : 'p') + i);
  if (r.entrouRetomada) ultimaResposta = { ...r, texto: r.texto + ' Compare novamente as duas evidências e responda à pergunta mais curta.' };
  redesenhar(false);
}

const PISTAS = {
  q1: { flags: { barras: { ano: 1970, modo: 'porcento' } }, botoes: [['1960', { barras: { ano: 1960, modo: 'porcento' } }], ['1970', { barras: { ano: 1970, modo: 'porcento' } }]] },
  q2: { flags: { colheitadeira: true, terras: true, familia: true } },
  q3: { flags: { regioes: ['se', 'co'], rodovias: true } },
  q4a: { flags: { mancha: true, fluxos: false, limites: true }, deCima: true },
  q4b: { flags: { fluxos: true, limites: true, mancha: false } },
  q5: { flags: { camada: 'servicos' }, botoes: [['Moradia', { camada: 'moradia' }], ['Mobilidade', { camada: 'mobilidade' }], ['Serviços', { camada: 'servicos' }]] },
  q6a: { flags: { rota: 'esg1' }, botoes: [['Caminho 1', { rota: 'esg1' }], ['Caminho 2', { rota: 'esg2' }]] },
  q6b: { flags: { rota: 'lixao' }, botoes: [['Lixão', { rota: 'lixao' }], ['Triagem e aterro', { rota: 'aterro' }]] },
  q7: { flags: { fabricaMovida: true } },
};
function abrirPista(per) {
  const base = PISTAS[per.id] || { flags: {} };
  pista = { flags: { ...base.flags }, deCima: base.deCima };
  recolher(false);
  aviso3d('Pista', per.pista, (base.botoes || []).map(([t, f]) => [t, () => { Object.assign(pista.flags, f); aplicarVista(); }]));
  aplicarVista(); acomodar(true);
}

function recolher(simples) {
  $('folha').hidden = true; $('btReabrir').hidden = false;
  $('btReabrir').textContent = passo === 'responder' && !simples ? 'Voltar à pergunta' : 'Voltar à cena';
  acomodar(false);
}
function reabrir() {
  $('folha').hidden = false; $('btReabrir').hidden = true;
  if (pista) { pista = null; fecharBalao(); aplicarVista(); }
  acomodar(true);
}
$('btRecolher').onclick = () => recolher(true);
$('btReabrir').onclick = reabrir;

function aviso3d(titulo, texto, botoes = []) {
  $('balaoTitulo').textContent = titulo; $('balaoTexto').textContent = texto;
  $('balaoBotoes').innerHTML = ''; $('balaoBotoes').append(...botoes.map(([t, f]) => botao(t, f)));
  $('balao').hidden = false;
}
function fecharBalao() { $('balao').hidden = true; }
$('balaoFechar').onclick = fecharBalao;

function irParaCena(i) {
  calar(); fecharBalao(); pista = null; evolucao = null; verCena = i; ultimaResposta = null;
  const c = atual();
  passo = !revendo() && !noFim() && !c.desafio && E.registro(p, c.perguntas[0]?.id).certa ? (E.perguntaAtual(p, c) ? 'responder' : 'retorno') : 'observar';
  if (!revendo() && c.desafio && p.plano.ok) passo = 'retorno';
  if (!revendo() && !c.desafio && E.registro(p, E.perguntaAtual(p, c)?.id).erros > 0) passo = 'responder';
  uiNova(); $('folha').hidden = false; $('btReabrir').hidden = true;
  aplicarVista(); desenhar(); $('corpo').scrollTop = 0; acomodar(true);
}

// ---------------- evolução e expansão ----------------
const nivelAlcancado = () => noFim() ? 5 : nivelDaMaquete();
let tocando = null;
function abrirEvolucao() {
  fecharPaineis(); pista = null; fecharBalao(); evolucao = 0; $('folha').hidden = false; $('btReabrir').hidden = true; aplicarVista(); desenhar(); acomodar(true);
}
function pararEvolucao() { clearInterval(tocando); tocando = null; }
function fecharEvolucao() { pararEvolucao(); evolucao = null; aplicarVista(); desenhar(); acomodar(true); }
function desenharEvolucao(q, titulo) {
  const max = Math.floor(verCena !== null || noFim() ? 5 : nivelDaMaquete());
  titulo('Evolução e expansão da cidade');
  q.append(par(`Etapa ${evolucao + 1} de ${max + 1}: ${ETAPAS[evolucao].nome}`, 'pergunta'));
  q.append(par('Cada cor de spray no chão marca a área ocupada em uma etapa. São etapas do cenário fictício, e não anos. As etapas seguintes aparecem conforme a turma avança.', 'nota'));
  q.append(el('ul', { className: 'legenda' }, ETAPAS.slice(0, max + 1).map((e, i) => { const s = el('span', { className: 'amostra area' }); s.style.setProperty('--c', e.cor); return el('li', { className: i === evolucao ? 'agora' : '' }, s, `${i + 1}. ${e.nome}`); })));
  const mudar = n => { evolucao = Math.max(0, Math.min(max, n)); aplicarVista(); desenhar(); };
  q.append(linha(botao('Etapa anterior', () => { pararEvolucao(); mudar(evolucao - 1); }), botao('Etapa seguinte', () => { pararEvolucao(); mudar(evolucao + 1); })));
  q.append(linha(botao(tocando ? 'Pausar a expansão' : 'Tocar do começo', () => {
    if (tocando) { pararEvolucao(); desenhar(); return; }
    mudar(0); tocando = setInterval(() => { if (evolucao >= max) { pararEvolucao(); desenhar(); } else mudar(evolucao + 1); }, 2600); desenhar();
  }, 'principal'), botao('Fechar a evolução', fecharEvolucao)));
}
$('btEvolucao').onclick = () => { if (evolucao === null) abrirEvolucao(); else fecharEvolucao(); };

// ---------------- síntese ----------------
let pecaNaMao = null;
function desenharSintese(q, titulo) {
  titulo('Síntese: montem o esquema');
  q.append(par('Toquem em uma peça e depois no lugar dela. Tocar em um lugar ocupado devolve a peça.', 'observe'));
  const s = p.sintese, usadas = Object.values(s.lugares), r = E.avaliarSintese(p, ESQUEMA);
  q.append(el('div', { className: 'pecas' }, Object.keys(ESQUEMA.pecas).filter(k => !usadas.includes(k)).sort((a, b) => ESQUEMA.pecas[a].localeCompare(ESQUEMA.pecas[b])).map(k => { const b = alternavel(ESQUEMA.pecas[k], pecaNaMao === k, () => { pecaNaMao = pecaNaMao === k ? null : k; redesenhar(); }); b.dataset.peca = k; return b; })));
  const lugar = id => {
    const l = ESQUEMA.lugares.find(x => x.id === id), tem = s.lugares[id];
    const b = botao(tem ? ESQUEMA.pecas[tem] : l.rotulo + ': toque aqui', () => { if (tem) delete s.lugares[id]; else if (pecaNaMao) { s.lugares[id] = pecaNaMao; pecaNaMao = null; } salvar(); redesenhar(); }, 'lugar' + (tem ? (l.aceita.includes(tem) ? ' certo' : ' trocar') : ''));
    b.dataset.lugar = id; return b;
  };
  q.append(el('div', { className: 'esquema' }, el('div', { className: 'dupla' }, lugar('a'), el('b', { textContent: '+' }), lugar('b')), el('i', { textContent: '↓' }), lugar('c'), el('i', { textContent: '↓' }), lugar('d'), el('i', { textContent: '↓' }), lugar('e'), el('p', { textContent: 'Ramos', className: 'rot' }), lugar('f'), lugar('g')));
  if (r.erradas.length) q.append(par('As peças com borda tracejada vermelha estão fora do lugar. Pensem: o que veio antes e causou o quê?', 'aviso-erro'));
  if (r.ok) q.append(par('Esquema completo: causas, consequência e os dois ramos.', 'certa'), linha(botao('Ir para o nosso bairro', () => { s.ok = true; salvar(); uiNova(); redesenhar(false); acomodar(true); }, 'principal')));
}

// ---------------- diagnóstico local e croqui ----------------
const CORES_CROQUI = ['#121014', '#e4143c', '#1763d6'];
let corCroqui = 0, selo = null;
function desenharCroqui(c, tracos) {
  const g = c.getContext('2d'); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, c.width, c.height);
  g.lineCap = g.lineJoin = 'round';
  for (const t of tracos) {
    g.strokeStyle = g.fillStyle = CORES_CROQUI[t.c];
    if (t.selo) { const [x, y] = t.p[0]; g.lineWidth = 4; g.font = '700 22px system-ui'; g.textAlign = 'center';
      if (t.selo === 'casa') { g.strokeRect(x - 18, y - 8, 36, 28); g.beginPath(); g.moveTo(x - 24, y - 8); g.lineTo(x, y - 30); g.lineTo(x + 24, y - 8); g.stroke(); }
      else if (t.selo === 'rua') { g.beginPath(); g.moveTo(x - 60, y - 12); g.lineTo(x + 60, y - 12); g.moveTo(x - 60, y + 12); g.lineTo(x + 60, y + 12); g.stroke(); }
      else { g.beginPath(); g.arc(x, y, 20, 0, 7); g.stroke(); g.fillText(t.selo, x, y + 8); } }
    else { g.lineWidth = 5; g.beginPath(); t.p.forEach((pt, i) => g[i ? 'lineTo' : 'moveTo'](...pt)); if (t.p.length === 1) g.lineTo(t.p[0][0] + 0.5, t.p[0][1]); g.stroke(); }
  }
}
function desenharLocal(q, titulo) {
  titulo('Agora no nosso lugar');
  const l = p.local;
  q.append(par('Escolham uma rua ou um bairro conhecido. Registrem três problemas que dá para observar, uma evidência e uma proposta para cada um.', 'observe'));
  q.append(par('Não escrevam nomes de pessoas, número de casa nem endereço de alguém.', 'nota'));
  const campo = (rotulo, valor, aoMudar, nome) => { const t = el('input', { type: 'text', value: valor, maxLength: 160, oninput: ev => { aoMudar(ev.target.value); salvar(); } }); t.dataset.campo = nome; return el('label', {}, rotulo, t); };
  q.append(campo('Rua ou bairro', l.lugar, v => { l.lugar = v; }, 'lugar'));
  l.itens.forEach((it, i) => q.append(el('fieldset', {}, el('legend', { textContent: 'Problema ' + (i + 1) }), campo('O que observamos', it.problema, v => { it.problema = v; }, `problema${i}`), campo('Evidência', it.evidencia, v => { it.evidencia = v; }, `evidencia${i}`), campo('Proposta', it.proposta, v => { it.proposta = v; }, `proposta${i}`))));
  q.append(el('h4', { textContent: 'Croqui' }), par('Desenhem com o dedo ou escolham um selo e toquem no lugar. Quem preferir pode desenhar no papel.', 'nota'));
  const c = el('canvas', { width: 600, height: 400, className: 'croqui', ariaLabel: 'Área para o croqui do lugar escolhido' });
  desenharCroqui(c, l.tracos);
  let traco = null;
  const ondeEsta = ev => { const b = c.getBoundingClientRect(); return [Math.round((ev.clientX - b.left) / b.width * 600), Math.round((ev.clientY - b.top) / b.height * 400)]; };
  c.onpointerdown = ev => { ev.preventDefault(); if (l.tracos.length > 300) return; traco = { c: corCroqui, p: [ondeEsta(ev)] }; if (selo) traco.selo = selo; l.tracos.push(traco); try { c.setPointerCapture(ev.pointerId); } catch { /* sem captura */ } desenharCroqui(c, l.tracos); };
  c.onpointermove = ev => { if (!traco || traco.selo || traco.p.length > 400) return; traco.p.push(ondeEsta(ev)); desenharCroqui(c, l.tracos); };
  c.onpointerup = c.onpointercancel = () => { traco = null; salvar(); };
  q.append(c);
  q.append(linha(...['Preto', 'Vermelho', 'Azul'].map((n, i) => alternavel(n, corCroqui === i, () => { corCroqui = i; redesenhar(); }))));
  q.append(linha(alternavel('Traço livre', !selo, () => { selo = null; redesenhar(); }), ...[['casa', 'Selo casa'], ['rua', 'Selo rua'], ['1', 'Selo 1'], ['2', 'Selo 2'], ['3', 'Selo 3']].map(([k, n]) => alternavel(n, selo === k, () => { selo = k; redesenhar(); }))));
  q.append(linha(botao('Pôr o selo no centro', () => { if (!selo) return avisar('Escolham um selo primeiro.', 3000); const n = l.tracos.length; l.tracos.push({ c: corCroqui, selo, p: [[150 + (n % 4) * 100, 110 + (Math.floor(n / 4) % 3) * 90]] }); salvar(); redesenhar(); }), botao('Desfazer', () => { l.tracos.pop(); salvar(); redesenhar(); }), botao('Apagar croqui', () => { l.tracos = []; salvar(); redesenhar(); })));
  const papel = el('input', { type: 'checkbox', checked: l.papel, onchange: ev => { l.papel = ev.target.checked; salvar(); } }); papel.dataset.campo = 'papel';
  q.append(el('label', { className: 'marcar' }, papel, 'Fizemos o croqui no papel.'));
  const res = el('div');
  q.append(linha(botao('Montar o plano final', () => { const r = E.avaliarLocal(p); if (r.ok) { l.ok = true; salvar(); redesenhar(false); abrirFinal(); } else { res.innerHTML = ''; res.append(el('div', { className: 'aviso-erro' }, el('ul', {}, r.faltas.map(f => el('li', { textContent: f }))))); res.scrollIntoView({ block: 'nearest' }); } }, 'principal')), res);
}

function abrirFinal() {
  fecharPaineis(); fecharBalao();
  const t = $('finalCorpo'), pl = p.plano; t.innerHTML = '';
  t.append(par(PERGUNTA_CENTRAL, 'central'));
  t.append(el('h3', { textContent: 'Conselho da cidade (cenário fictício)' }), el('ul', {}, Object.entries(pl.acoes).map(([a, l]) => el('li', {}, el('strong', { textContent: acao(a).nome }), ` · ${acao(a).locais.find(x => x.id === l).nome}${pl.primeira === a ? ' · FAZER PRIMEIRO' : ''}`))));
  t.append(el('ul', {}, pl.tres.map(id => el('li', { textContent: `${problema(id).nome}: ${pl.ligacoes[id] === 'depois' ? 'próxima etapa' : acao(pl.ligacoes[id])?.nome || ''}` }))));
  t.append(par(retornoDoPlano()), par('Prioridade: ' + (pl.justPrioridade.trim() || 'explicada oralmente.')), par('Pendência: ' + (pl.justPendencia.trim() || 'explicada oralmente.')));
  const nome = id => ESQUEMA.pecas[p.sintese.lugares[id]] || '';
  t.append(el('h3', { textContent: 'Nosso esquema' }), par(`${nome('a')} + ${nome('b')} → ${nome('c')} → ${nome('d')} → ${nome('e')}`), par('Ramo: ' + nome('f')), par('Ramo: ' + nome('g')));
  t.append(el('h3', { textContent: 'No nosso lugar: ' + p.local.lugar }), el('div', { className: 'tres' }, p.local.itens.map((it, i) => el('article', {}, el('h4', { textContent: `${i + 1}. ${it.problema}` }), par('Evidência: ' + it.evidencia), par('Proposta: ' + it.proposta)))));
  if (p.local.tracos.length) { const c = el('canvas', { width: 600, height: 400, className: 'croqui', ariaLabel: 'Croqui do grupo' }); desenharCroqui(c, p.local.tracos); t.append(c); }
  if (p.local.papel) t.append(par('O croqui do grupo está no papel.'));
  t.append(par(AVISO_MAQUETE + '. As propostas locais são do grupo e precisam ser conferidas no lugar.', 'nota'));
  $('final').hidden = false;
}
$('finalFechar').onclick = () => { $('final').hidden = true; };
$('finalImprimir').onclick = () => window.print();
$('finalEditar').onclick = () => { $('final').hidden = true; p.local.ok = false; salvar(); redesenhar(false); };

// ---------------- painéis: cenas, fontes, reinício ----------------
function fecharPaineis() { $('painel').hidden = true; $('confirmar').hidden = true; }
function abrirPainel(titulo, ...nos) { $('painelTitulo').textContent = titulo; $('painelCorpo').innerHTML = ''; $('painelCorpo').append(...nos.flat().filter(Boolean)); $('painel').hidden = false; }
$('painelFechar').onclick = fecharPaineis;
$('btCenas').onclick = () => {
  abrirPainel('Cenas', el('div', { className: 'opcoes' }, CENAS.map((c, i) => {
    const feita = i < p.cena, agora = i === p.cena;
    const b = botao(feita || agora ? `${i + 1}. ${c.curto} (${feita ? 'concluída' : 'atual'})` : `${i + 1}. Cena fechada`, () => { fecharPaineis(); irParaCena(agora ? null : i); });
    b.disabled = !feita && !agora; return b;
  })), noFim() ? linha(botao('Esquema, nosso lugar e plano final', () => { fecharPaineis(); irParaCena(null); }, 'principal')) : null);
};
$('btMais').onclick = () => abrirPainel('Mais opções',
  par(`Progresso guardado neste aparelho: ${p.concluidas.length} de ${CENAS.length} cenas concluídas.`),
  botao('Fontes e dados', () => abrirPainel('Fontes e dados', el('ul', { className: 'fontes' }, FONTES.map(f => el('li', {}, el('strong', { textContent: `${f.dado} (${f.ano}). ` }), f.fonte, f.url ? el('a', { href: f.url, target: '_blank', rel: 'noopener', textContent: ' Abrir fonte' }) : null))), par('A maquete, os bairros, as famílias, a empresa, os custos e os créditos são fictícios. ' + CREDITOS, 'nota'))),
  p.local.ok ? botao('Mostrar o plano final', abrirFinal) : null,
  ambiente !== 'tela' ? botao('Sair da câmera e continuar em 3D', () => { fecharPaineis(); sair(); }) : null,
  botao('Reiniciar atividade', () => { fecharPaineis(); $('confirmar').hidden = false; }, 'perigo'));
$('btCancela').onclick = fecharPaineis;
$('btConfirma').onclick = () => { p = E.novoProgresso(); salvar(); fecharPaineis(); pararEvolucao(); $('final').hidden = true; pecaNaMao = null; erradas = new Set(); if (ambiente === 'inicio') textoInicio(); else irParaCena(null); avisar('Atividade reiniciada.', 3000); };
$('btInicioReiniciar').onclick = () => { $('confirmar').hidden = false; };

// ---------------- comandos sempre na tela ----------------
$('btGiraEsq').onclick = () => { A.girar(ancora, 1); aplicarAncora(); };
$('btGiraDir').onclick = () => { A.girar(ancora, -1); aplicarAncora(); };
$('btMenos').onclick = () => { A.aumentar(ancora, -1); aplicarAncora(); };
$('btMais2').onclick = () => { A.aumentar(ancora, 1); aplicarAncora(); };
$('btReposicionar').onclick = () => { if (ambiente === 'ra' || ambiente === 'sim') { A.reposicionar(ancora); soltarAncora(); atualizarSala(); } };
$('btVoltar').onclick = () => {
  fecharPaineis(); fecharBalao();
  if (evolucao !== null) fecharEvolucao();
  A.restaurar(ancora); aplicarAncora(); reabrir();
  if (ambiente !== 'tela') guiar = 10;
};
$('btPausar').onclick = () => { pausado = !pausado; $('btPausar').textContent = pausado ? 'Continuar' : 'Pausar'; $('btPausar').setAttribute('aria-pressed', pausado); if (pausado) calar(); };
$('btRepetir').onclick = () => { if (pausado) $('btPausar').click(); maquete.repetir(); };

function avisar(texto, tempo = 0) { const m = $('mensagem'); m.textContent = texto; m.hidden = !texto; clearTimeout(avisar.t); if (tempo) avisar.t = setTimeout(() => { m.hidden = true; }, tempo); }
$('mensagem').onclick = () => avisar('');

// ---------------- entrar, sair e sala ----------------
let faseSala = '';
function atualizarSala() {
  const naSala = ambiente === 'ra' || ambiente === 'sim';
  aplicarAncora();
  const chave = ambiente + ancora.fase; if (chave === faseSala) return; faseSala = chave;
  const colocando = naSala && ancora.fase !== 'fixada';
  $('posicionar').hidden = !colocando; $('btFixar').hidden = !(naSala && ancora.fase === 'previa');
  $('instrucao').textContent = !colocando ? '' : ancora.fase === 'perdida' ? 'Aponte novamente para a superfície'
    : ancora.fase === 'procurando' ? 'Aponte para o chão ou para uma carteira e mova o celular devagar'
      : 'Prévia: mova o celular para escolher o lugar. Use girar e tamanho. Depois toque em Fixar aqui.';
  document.body.classList.toggle('colocando', colocando);
}
function textoInicio() {
  const n = p.concluidas.length;
  $('retomada').textContent = n ? `Há uma atividade guardada: ${n} de ${CENAS.length} cenas concluídas.` : '';
  $('btInicioReiniciar').hidden = !n;
}
function comecar(qual) {
  const modo = document.querySelector('input[name=modo]:checked').value;
  if (modo !== ancora.modo) { ancora.modo = modo; A.restaurar(ancora); }
  const primeiraVez = ambiente === 'inicio';
  ambiente = qual; faseSala = ''; document.body.dataset.ambiente = qual;
  $('inicio').hidden = true; $('hud').hidden = false;
  mesaSimulada.visible = qual === 'sim'; orbita.enabled = qual !== 'ra';
  $('btReposicionar').disabled = qual === 'tela'; $('seloSim').hidden = qual !== 'sim';
  if (qual !== 'tela') A.reposicionar(ancora);
  if (qual === 'sim') { const L = A.comprimento(ancora); camera.position.set(0, L * 1.15, L * 1.35); orbita.target.set(0, 0, 0); orbita.update(); }
  aplicarAncora();
  if (primeiraVez) irParaCena(null); else redesenhar();
  atualizarSala(); centrarImagem(); enquadrar(true); setTimeout(() => { centrarImagem(); enquadrar(true); }, 90);
}
function sair() { if (ambiente === 'ra') renderer.xr.getSession()?.end(); else comecar('tela'); }
$('btTela').onclick = () => comecar('tela');

let temRA = false;
(async () => {
  try { temRA = !!(navigator.xr && isSecureContext && await navigator.xr.isSessionSupported('immersive-ar')); } catch { temRA = false; }
  $('suporte').textContent = temRA || SIMULAR ? 'Este aparelho informa que aceita Realidade Aumentada.' : 'Este aparelho ou navegador não aceita a RA desta atividade (é preciso Chrome em Android compatível). Use "Explorar sem câmera": as evidências, perguntas e decisões são as mesmas.';
})();
let fonteHit = null, ultimoHit = null, ancoraXR = null, pedidoFixar = false, geracao = 0;
function soltarAncora() { geracao++; try { ancoraXR?.delete(); } catch { /* já removida */ } ancoraXR = null; pedidoFixar = false; }
const raio = new THREE.Raycaster();
$('btRA').onclick = async () => {
  if (SIMULAR) return comecar('sim');
  if (!temRA) { comecar('tela'); return avisar('A Realidade Aumentada não está disponível neste aparelho. A mesma atividade foi aberta em 3D, com o mesmo progresso.', 10000); }
  let sessao;
  try {
    sessao = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'dom-overlay'], optionalFeatures: ['anchors'], domOverlay: { root: $('interface') } });
    renderer.xr.setReferenceSpaceType('local'); await renderer.xr.setSession(sessao);
    fonteHit = await sessao.requestHitTestSource({ space: await sessao.requestReferenceSpace('viewer') });
    sessao.addEventListener('end', () => { fonteHit = null; soltarAncora(); camera.fov = 40; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); comecar('tela'); });
    camera.clearViewOffset(); comecar('ra');
  } catch (e) {
    console.warn(e); sessao?.end().catch(() => {}); comecar('tela');
    avisar(`Não consegui abrir a câmera para a Realidade Aumentada (código: ${e.name}). A mesma atividade está em 3D, com o mesmo progresso.`, 14000);
  }
};
function concluirFixacao() { if (A.fixar(ancora)) { atualizarSala(); maquete.repetir(); redesenhar(); } }
$('btFixar').onclick = () => { if (ancora.fase !== 'previa') return; if (ambiente === 'ra') pedidoFixar = true; else concluirFixacao(); };
$('interface').addEventListener('beforexrselect', e => { if (e.target !== $('interface') && e.target !== $('hud')) e.preventDefault(); });

const m4 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), eixoY = new THREE.Vector3();
const rumoPara = (a, o) => Math.atan2(o.x - a.x, o.z - a.z);
function quadroXR(frame) {
  const ref = renderer.xr.getReferenceSpace(), pose = frame.getViewerPose(ref);
  let ok = !!pose && !pose.emulatedPosition && frame.session.visibilityState !== 'hidden', poseAncora = null;
  if (ancoraXR) { poseAncora = frame.getPose(ancoraXR.anchorSpace, ref); if (!poseAncora) ok = false; }
  A.rastreio(ancora, ok);
  if (ok && poseAncora && ancora.fase === 'fixada') { const t = poseAncora.transform.position; ancora.posicao = [t.x, t.y, t.z]; }
  if (ok && fonteHit && (ancora.fase === 'procurando' || ancora.fase === 'previa')) {
    const hit = frame.getHitTestResults(fonteHit)[0], h = hit?.getPose(ref);
    let s = null;
    if (h) { m4.fromArray(h.transform.matrix); eixoY.setFromMatrixColumn(m4, 1); if (eixoY.y > 0.9) { v1.setFromMatrixPosition(m4); const o = pose.transform.position; v2.set(o.x, o.y, o.z); s = { posicao: v1.toArray(), rumo: rumoPara(v1, v2) }; } }
    ultimoHit = s ? hit : null;
    A.superficie(ancora, s);
    if (pedidoFixar && ancora.fase === 'previa') {
      pedidoFixar = false; const minha = ++geracao;
      ultimoHit?.createAnchor?.().then(a => { if (minha === geracao) ancoraXR = a; else a.delete(); }).catch(() => { /* sem âncora: vale a posição na sala */ });
      concluirFixacao();
    }
  }
  atualizarSala();
}
const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
window.sim = { perdido: false, perder(s) { this.perdido = s; } };
function quadroSim() {
  A.rastreio(ancora, !window.sim.perdido);
  if (ancora.fase === 'procurando' || ancora.fase === 'previa') { camera.updateMatrixWorld(); raio.setFromCamera(new THREE.Vector2(0, 0), camera); const ponto = raio.ray.intersectPlane(plano, v1); A.superficie(ancora, ponto && ponto.length() < 3 ? { posicao: ponto.toArray(), rumo: rumoPara(ponto, camera.position) } : null); }
  atualizarSala();
}

// ---------------- etiquetas presas à maquete ----------------
const ICONES = { maquina: 'M3 15h4l1-5h6l2 5h5M7 18a2 2 0 100-.1M17 18a2 2 0 100-.1', mapa: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', fabrica: 'M3 21V11l6 4v-4l6 4V5h4v16z', seta: 'M4 12h15M13 6l6 6-6 6', linha: 'M4 12h3M10 12h4M17 12h3', onibus: 'M5 5h14v11H5zM5 10h14M8 19a1 1 0 100-.1M16 19a1 1 0 100-.1', casa: 'M4 11l8-7 8 7M6 10v10h12V10', moeda: 'M12 3a9 9 0 100 18 9 9 0 000-18M9 15l6-6M9 9h.1M15 15h.1', gota: 'M12 3s7 8 7 12a7 7 0 01-14 0c0-4 7-12 7-12z', lixo: 'M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14', escola: 'M3 9l9-5 9 5-9 5zM7 12v5c3 3 7 3 10 0v-5', ponto: 'M12 8a4 4 0 100 8 4 4 0 000-8' };
const botoesEtiqueta = new Map();
const tela3 = new THREE.Vector3();
function posicionarEtiquetas() {
  const v = vistaAtual(), mostrar = evolucao === null && !faseFinal() && maquete.grupo.visible && maquete.conteudo.visible && !v.flags.quadro && passo !== 'responder';
  const comPista = !!pista;
  const lista = (mostrar || comPista) && maquete.grupo.visible && !v.flags.quadro ? maquete.etiquetas(v) : [];
  const cam = ambiente === 'ra' ? (renderer.xr.getCamera().cameras[0] || camera) : camera;
  const topo = $('topo').getBoundingClientRect().bottom + 4;
  const baixo = largo() ? innerHeight - 8 : Math.min($('barra').getBoundingClientRect().top, $('folha').hidden ? innerHeight : $('folha').getBoundingClientRect().top) - 4;
  const direita = largo() && !$('folha').hidden ? innerWidth - 480 : innerWidth;
  maquete.grupo.updateMatrixWorld(true);
  const vistos = new Set(), postos = [];
  // no bairro, em tela alta, os nomes sobem para o espaço livre acima da maquete e não cobrem as ruas
  let teto = Infinity;
  if (v.escala === 'bairro' && innerHeight > innerWidth) {
    for (const x of [-0.5, 0.5]) teto = Math.min(teto, (1 - tela3.set(x, 0.05, -0.33).applyMatrix4(maquete.conteudo.matrixWorld).project(cam).y) / 2 * innerHeight);
  }
  for (const e of lista) {
    let b = botoesEtiqueta.get(e.id);
    if (!b) {
      b = el('button', { type: 'button', className: 'etiqueta' }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg><span></span>'; b.onclick = () => tocar(b.dataset.id);
      b.dataset.id = e.id; $('etiquetas').append(b); botoesEtiqueta.set(e.id, b);
    }
    b.querySelector('path').setAttribute('d', ICONES[e.icone] || ICONES.ponto);
    const sp = b.querySelector('span'); if (sp.textContent !== e.texto) sp.textContent = e.texto;
    b.dataset.tipo = e.tipo;
    b.classList.toggle('marcada', (v.cena === 'c5' && p.problemas5.includes(e.id)) || (v.cena === 'c8' && ui.marcado === e.id));
    tela3.copy(e.pos).applyMatrix4(maquete.conteudo.matrixWorld).project(cam);
    const x = (tela3.x + 1) / 2 * innerWidth, y = (1 - tela3.y) / 2 * innerHeight;
    if (tela3.z > 1 || x < 4 || x > direita - 4 || y < topo + 10 || y > baixo) { b.hidden = true; continue; }
    b.hidden = false; vistos.add(e.id);
    const w = b.offsetWidth || 120, h = 44;
    const cx = Math.max(w / 2 + 3, Math.min(direita - w / 2 - 3, x));
    let ty = Math.min(y - h - 8, teto - h - 4), n = 0;
    const bate = t => postos.some(o => Math.abs(o.x - cx) < (o.w + w) / 2 + 2 && Math.abs(o.y - t) < h + 1);
    while (bate(ty) && n++ < 6) ty -= h + 2;
    if (bate(ty) || ty < topo - 6) { b.hidden = true; continue; }
    postos.push({ x: cx, y: ty, w });
    b.style.transform = `translate(${Math.round(cx - w / 2)}px, ${Math.round(ty)}px)`;
    b.style.setProperty('--haste', Math.max(6, y - ty - h) + 'px');
  }
  for (const [id, b] of botoesEtiqueta) if (!vistos.has(id)) b.hidden = true;
}
let guiar = 0;
function guia(dt) {
  const s = $('seta');
  if (guiar <= 0 || ancora.fase !== 'fixada') { s.hidden = true; return; }
  guiar -= dt;
  const cam = ambiente === 'ra' ? (renderer.xr.getCamera().cameras[0] || camera) : camera;
  maquete.grupo.getWorldPosition(v1);
  const local = v1.clone().applyMatrix4(cam.matrixWorldInverse), proj = v1.project(cam);
  const fora = local.z > 0 || Math.abs(proj.x) > 0.8 || Math.abs(proj.y) > 0.8;
  s.hidden = false;
  s.textContent = fora ? 'Vire o celular nesta direção →' : 'A cena está na tela.';
  s.style.transform = fora ? `translateX(-50%) rotate(${-Math.atan2(local.y, local.x)}rad)` : 'translateX(-50%)';
  if (!fora) guiar = Math.min(guiar, 1.5);
}

// ---------------- laço ----------------
let anterior = 0;
renderer.setAnimationLoop((tempo, frame) => {
  const dt = Math.min(0.1, Math.max(0, (tempo - anterior) / 1000)); anterior = tempo;
  if (ambiente === 'ra' && frame) quadroXR(frame); else if (ambiente === 'sim') quadroSim();
  if (voo && ambiente === 'tela') { voo.t = Math.min(1, voo.t + dt / 0.8); const k = voo.t * voo.t * (3 - 2 * voo.t); camera.position.lerpVectors(voo.p0, voo.p1, k); orbita.target.lerpVectors(voo.a0, voo.a1, k); if (voo.t >= 1) voo = null; }
  if (ambiente !== 'inicio') maquete.animar(dt, { pausado, instantaneo: PARADO });
  if (ambiente !== 'ra') orbita.update();
  renderer.render(cena3d, camera);
  if (ambiente !== 'inicio') { posicionarEtiquetas(); guia(dt); }
});

$('titulo').textContent = TITULO; document.title = TITULO;
$('perguntaCentral').textContent = PERGUNTA_CENTRAL;
$('creditos').textContent = CREDITOS;
uiNova(); textoInicio();
ligarChromebook({ camera, orbita, ativo: () => ambiente === 'tela', parar: () => { voo = null; }, recentrar: () => enquadrar(false),
  esconder: ['#btRA', '#inicio fieldset', '#suporte', '#btReposicionar'], principal: '#btTela', rotulo: 'Começar neste Chromebook' });
window.appPronto = true;
window.cidade = { get progresso() { return p; }, get passo() { return passo; }, get cena() { return atual().id; }, get ambiente() { return ambiente; }, get ui() { return ui; }, ancora, maquete, camera, renderer, cena3d, vista: vistaAtual,
  adiantar(s) { for (let i = 0; i < s * 20; i++) maquete.animar(0.05); } };
