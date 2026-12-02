// Telas, ciclo de aprendizagem, vista 3D e Realidade Aumentada.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PERIODOS, CARTOES, CONEXOES, CONTORNO_BRASIL, LUGARES, AVISOS, CREDITOS, TITULO } from './conteudo.js';
import { ligarChromebook } from './chromebook.js';
import * as E from './estado.js';
import * as A from './ancora.js';
import { criarMaquete, POSICOES, projetar } from './maquete.js';

const $ = id => document.getElementById(id);
const SIMULAR = new URLSearchParams(location.search).has('simular'); // ensaia a RA sem câmera, no computador
const PARADO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cartao = id => CARTOES.find(c => c.id === id);
const indice = id => CARTOES.findIndex(c => c.id === id);

let armazem; try { armazem = window.localStorage; } catch { armazem = null; }
armazem ??= { dados: {}, getItem(k) { return this.dados[k] ?? null; }, setItem(k, v) { this.dados[k] = v; } };

let progresso = E.ler(armazem, CARTOES);
const ancora = A.novaAncora('carteira');
let ambiente = 'inicio';          // 'inicio', 'tela' (3D), 'ra' (WebXR) ou 'sim' (ensaio da RA)
let foco = E.ultimoLiberado(progresso, CARTOES).id;
let passo = 'observar';           // abertura, observar, ler, responder, retorno, completa
let recolhida = null;             // quando o aluno toca em "Ver pista"
let ultimaPista = '', erradas = new Set(), detalheVisto = false, comparando = false;

// ---------------- cena ----------------
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
$('palco').appendChild(renderer.domElement);
const cena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.01, 40);
const orbita = new OrbitControls(camera, renderer.domElement);
orbita.enableDamping = true; orbita.maxPolarAngle = 1.48; orbita.minDistance = 0.08; orbita.maxDistance = 8;
const maquete = criarMaquete('img/');
cena.add(maquete.grupo);
const mesaSimulada = new THREE.Mesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9b7a52' }));
mesaSimulada.position.y = -0.002; mesaSimulada.visible = false; cena.add(mesaSimulada);

// ---------------- posição, tamanho e giro ----------------
function aplicarAncora() {
  const m = maquete.grupo, naSala = ambiente === 'ra' || ambiente === 'sim';
  m.scale.setScalar(A.comprimento(ancora));
  if (naSala) {
    m.position.fromArray(ancora.posicao); m.rotation.set(0, A.anguloTotal(ancora), 0);
    const emPrevia = ancora.fase === 'previa' || (ancora.fase === 'perdida' && ancora.antesDaPerda === 'previa');
    m.visible = ancora.fase !== 'procurando' && ancora.fase !== 'perdida';
    maquete.previa.visible = emPrevia; maquete.conteudo.visible = !emPrevia;
  } else {
    m.position.set(0, 0, 0); m.rotation.set(0, ancora.giro * Math.PI / 180, 0); m.visible = true;
    maquete.previa.visible = false; maquete.conteudo.visible = true;
  }
  $('valorTamanho').textContent = A.textoTamanho(ancora);
  $('valorGiro').textContent = ancora.giro + '°';
}

// ---------------- câmera da vista 3D ----------------
let voo = null;
function voarPara(alvo, posicao, imediato) {
  if (imediato || PARADO) { camera.position.copy(posicao); orbita.target.copy(alvo); orbita.update(); voo = null; return; }
  voo = { t: 0, a0: orbita.target.clone(), p0: camera.position.clone(), a1: alvo, p1: posicao };
}
orbita.addEventListener('start', () => { voo = null; });
// folha ao lado da maquete: tela larga ou celular deitado (mesma condição do CSS)
const folhaAoLado = () => matchMedia('(orientation:landscape) and (min-width:900px), (orientation:landscape) and (max-height:520px)').matches;
const larguraLado = () => $('rodape').offsetWidth || 440;
function enquadrar(imediato) {
  if (ambiente !== 'tela') return;
  const L = A.TAMANHOS[ancora.modo].base; // o enquadramento não muda com − e +, para o tamanho ser percebido
  let x = 0, largura = 1.08, alto = 0.07;
  if (passo === 'abertura') { const p = PERIODOS[E.periodoAtivo(progresso, CARTOES)]; x = (p.de + p.ate) / 2; largura = Math.max(0.36, p.ate - p.de + 0.05); alto = 0.05; }
  else if (passo !== 'completa') { x = Math.max(-0.37, Math.min(0.37, POSICOES[indice(foco)])); largura = cartao(foco).cenaExtra ? 0.42 : 0.31; alto = 0.122; }
  const aberto = $('folha').hidden ? 0 : Math.min(innerHeight * 0.6, $('folha').offsetHeight);
  const lado = folhaAoLado();
  const livreH = Math.max(0.3, (innerHeight - $('topo').offsetHeight - (lado ? 80 : aberto + 70)) / innerHeight);
  const livreW = lado ? (innerWidth - larguraLado()) / innerHeight : innerWidth / innerHeight;
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const dist = Math.max(largura / 2 / (t * livreW), 0.19 / (t * livreH)) * L * (passo === 'completa' ? 0.92 : 1);
  maquete.grupo.updateMatrixWorld();
  const alvo = maquete.grupo.localToWorld(new THREE.Vector3(x, alto, -0.02));
  const direcao = new THREE.Vector3(passo === 'completa' && livreW < 0.8 ? -0.55 : 0, passo === 'completa' ? 0.75 : 0.5, 0.85).normalize();
  voarPara(alvo, alvo.clone().addScaledVector(direcao, dist), imediato);
}
function centrarImagem() {
  // desloca a imagem para a parte da tela que a folha de texto não cobre
  if (ambiente === 'ra') return;
  const lado = folhaAoLado();
  const baixo = $('folha').hidden ? 60 : Math.min(innerHeight * 0.66, $('folha').offsetHeight + 60);
  const x = lado ? Math.round(larguraLado() / 2) - 10 : 0, y = lado ? 0 : (baixo - $('topo').offsetHeight) / 2;
  if (ambiente === 'sim') camera.clearViewOffset(); else camera.setViewOffset(innerWidth, innerHeight, x, y, innerWidth, innerHeight);
}
addEventListener('resize', () => {
  if (ambiente === 'ra') return;
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  centrarImagem(); enquadrar(true);
});

// ---------------- mapa em SVG (leitura e perguntas) ----------------
function mapaSVG({ destaque = [], letras = null }) {
  const pt = (lon, lat) => projetar(lon, lat).map(n => Math.round(n * 300));
  const contorno = CONTORNO_BRASIL.map(p => pt(...p).join(',')).join(' ');
  const marcas = letras
    ? Object.entries(letras).map(([letra, id]) => { const [x, y] = pt(LUGARES[id].lon, LUGARES[id].lat); return `<circle cx="${x}" cy="${y}" r="13" fill="#6b2c91"/><text x="${x}" y="${y + 5}" fill="#fff" text-anchor="middle" font-weight="700">${letra}</text>`; }).join('')
    : destaque.map(id => { const [x, y] = pt(LUGARES[id].lon, LUGARES[id].lat), esq = x > 150; return `<circle cx="${x}" cy="${y}" r="7" fill="#6b2c91"/><text x="${esq ? x - 11 : x + 11}" y="${y + 5}" text-anchor="${esq ? 'end' : 'start'}" font-weight="700" stroke="#fff" stroke-width="4" paint-order="stroke">${LUGARES[id].nome}</text>`; }).join('');
  const descricao = letras ? 'Mapa do Brasil com três pontos marcados por letras' : 'Mapa do Brasil com ' + destaque.map(id => LUGARES[id].nome).join(' e ') + ' em destaque';
  return `<figure class="mapa"><svg viewBox="0 0 305 305" role="img" aria-label="${descricao}"><polygon points="${contorno}" fill="#ecd07a" stroke="#5a4318" stroke-width="2"/>${marcas}</svg><figcaption>${AVISOS.mapa}</figcaption></figure>`;
}

// ---------------- montagem das telas ----------------
function el(tag, props = {}, ...filhos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos.filter(f => f !== null && f !== undefined && f !== false));
  return n;
}
const botao = (texto, acao, classe = '') => el('button', { type: 'button', textContent: texto, className: classe, onclick: acao });
const paragrafo = (texto, classe = '') => el('p', { textContent: texto, className: classe });
const bloco = html => { const d = document.createElement('div'); d.innerHTML = html; return d; };

const podeFalar = 'speechSynthesis' in window;
function calar() { if (podeFalar) speechSynthesis.cancel(); }
function botaoOuvir(texto) {
  if (!podeFalar) return null;
  const b = botao('Ouvir', () => {
    if (speechSynthesis.speaking) { calar(); b.textContent = 'Ouvir'; return; }
    const fala = new SpeechSynthesisUtterance(texto); fala.lang = 'pt-BR'; fala.rate = 0.95;
    fala.onend = fala.onerror = () => { b.textContent = 'Ouvir'; };
    speechSynthesis.speak(fala); b.textContent = 'Parar a leitura';
  });
  return b;
}

function atualizarMaquete() {
  const periodoAberto = E.periodoAtivo(progresso, CARTOES);
  const mostrarAtivo = passo !== 'abertura' && passo !== 'completa';
  maquete.aplicar({ liberados: progresso.liberados, concluidos: progresso.concluidos, foco, periodoAberto, mostrarAtivo, vistaCompleta: passo === 'completa' });
  if (mostrarAtivo && maquete.cartaoAtual() !== foco) maquete.mostrarCartao(cartao(foco), !PARADO);
}

function ir(novoPasso, { foco: novoFoco, mover = true } = {}) {
  calar();
  if (novoFoco && novoFoco !== foco) { foco = novoFoco; erradas = new Set(); ultimaPista = ''; detalheVisto = false; comparando = false; }
  passo = novoPasso; recolhida = null;
  desenhar(); atualizarMaquete();
  requestAnimationFrame(() => { centrarImagem(); if (mover) enquadrar(false); });
  setTimeout(() => { centrarImagem(); if (mover) enquadrar(false); }, 60);
}
function passoAtual() {
  if (progresso.completa) return ['completa', E.ultimoLiberado(progresso, CARTOES).id];
  const c = E.ultimoLiberado(progresso, CARTOES);
  if (!progresso.aberturas.includes(c.periodo)) return ['abertura', c.id];
  if (progresso.concluidos.includes(c.id)) return ['retorno', c.id];
  return [E.fase(progresso, c.id) === 'retomada' ? 'responder' : 'observar', c.id];
}
function retomar() { const [p, id] = passoAtual(); ir(p, { foco: id }); }

function desenhar() {
  const folha = $('folha'), corpo = $('corpo'), c = cartao(foco);
  const periodo = PERIODOS[passo === 'abertura' ? E.periodoAtivo(progresso, CARTOES) : c.periodo];
  document.documentElement.style.setProperty('--periodo', periodo.cor);
  document.documentElement.style.setProperty('--sobre-periodo', periodo.id === 'regencia' ? '#1c1a2e' : '#fff');
  $('chip').textContent = passo === 'completa' ? 'Linha completa' : `${periodo.nome} · ${periodo.anos}`;
  $('contagem').textContent = `${progresso.concluidos.length} de ${CARTOES.length} perguntas concluídas`;
  corpo.innerHTML = '';
  const antigo = foco !== E.ultimoLiberado(progresso, CARTOES).id && passo !== 'completa' && passo !== 'abertura';
  const titulo = t => { $('tituloFolha').textContent = t; };
  const linha = (...b) => corpo.append(el('div', { className: 'linha' }, ...b));
  const inspecionar = () => botao('Inspecionar peça', () => abrirPeca(c));

  if (passo === 'abertura') {
    titulo(periodo.nome);
    corpo.append(paragrafo(periodo.abertura));
    if (periodo.mapa) corpo.append(bloco(mapaSVG({ destaque: ['pa', 'ma', 'pe', 'ba', 'rs'] })));
    linha(botaoOuvir(periodo.nome + '. ' + periodo.abertura), botao(periodo.comecar, () => { E.marcarAbertura(progresso, c.periodo); salvar(); ir('observar'); }, 'principal'));
  } else if (passo === 'observar') {
    titulo(`${c.data} · ${c.titulo}`);
    corpo.append(el('p', { className: 'etapa', textContent: 'Observar' }), paragrafo(`Observe a colagem. Toque em "${c.detalhe.nome}", marcado sobre ela.`));
    if (detalheVisto) corpo.append(paragrafo(c.detalhe.texto, 'detalhe'));
    linha(inspecionar(), botao('Ver detalhe', () => verDetalhe(c)), botao('Ler o cartão', () => ir('ler', { mover: false }), 'principal'));
  } else if (passo === 'ler') {
    titulo(`${c.data} · ${c.titulo}`);
    corpo.append(el('p', { className: 'etapa', textContent: antigo ? 'Revisão de cartão concluído' : 'Ler ou ouvir' }),
      el('h3', { textContent: 'O que aconteceu?' }), paragrafo(c.oque), el('h3', { textContent: 'Por que isso importa?' }), paragrafo(c.porque));
    if (c.mapa) corpo.append(bloco(mapaSVG(c.mapa)));
    if (detalheVisto) corpo.append(paragrafo(c.detalhe.texto, 'detalhe'));
    if (c.comparar) corpo.append(comparador(c));
    if (progresso.concluidos.includes(c.id)) {
      corpo.append(el('h3', { textContent: 'Pergunta respondida' }), paragrafo(c.pergunta.texto), paragrafo(c.pergunta.opcoes[0].t, 'certa'), paragrafo(c.pergunta.retorno));
    }
    const fim = antigo ? botao('Voltar ao cartão atual', retomar, 'principal')
      : progresso.concluidos.includes(c.id) ? botao('Continuar', () => ir(progresso.completa ? 'completa' : 'retorno'), 'principal')
        : botao('Responder', () => ir('responder', { mover: false }), 'principal');
    linha(inspecionar(), botao('Ver detalhe', () => verDetalhe(c)), botaoOuvir(`${c.titulo}. O que aconteceu? ${c.oque} Por que isso importa? ${c.porque}`), fim);
  } else if (passo === 'responder') {
    const retomada = E.fase(progresso, c.id) === 'retomada', q = retomada ? c.retomada : c.pergunta;
    titulo(`${c.data} · ${c.titulo}`);
    if (retomada) corpo.append(el('p', { className: 'etapa', textContent: 'Vamos por partes' }), paragrafo(c.retomada.explicacao, 'guiada'));
    else corpo.append(el('p', { className: 'etapa', textContent: 'Responder · ' + c.pergunta.tipo }));
    const texto = retomada ? c.retomada.pergunta : c.pergunta.texto;
    corpo.append(el('p', { className: 'pergunta', textContent: texto }));
    if (!retomada && c.pergunta.mapa) corpo.append(bloco(mapaSVG(c.pergunta.mapa)));
    if (!retomada && c.comparar) corpo.append(comparador(c));
    if (ultimaPista) corpo.append(el('p', { className: 'aviso-erro', textContent: 'Ainda não. ' + ultimaPista }));
    const n = q.opcoes.length;
    let ordem = q.opcoes.map((_, i) => (i + indice(c.id)) % n);
    if (!retomada && c.pergunta.mapa) ordem = q.opcoes.map((_, i) => i).sort((a, b) => q.opcoes[a].t.localeCompare(q.opcoes[b].t));
    corpo.append(el('div', { className: 'opcoes' }, ...ordem.map(i => {
      const b = botao(q.opcoes[i].t, () => escolher(c, i)); b.dataset.opcao = i;
      if (erradas.has((retomada ? 'r' : 'p') + i)) { b.disabled = true; b.classList.add('errada'); }
      return b;
    })));
    linha(botao('Ver pista', () => verPista(c)), botaoOuvir((retomada ? c.retomada.explicacao + ' ' : '') + texto + ' ' + ordem.map(i => q.opcoes[i].t).join('. ')));
  } else if (passo === 'retorno') {
    titulo(`${c.data} · ${c.titulo}`);
    corpo.append(el('p', { className: 'etapa', textContent: 'Retorno' }), el('p', { className: 'certa', textContent: 'Isso mesmo.' }), paragrafo(c.pergunta.retorno));
    const ultimo = indice(c.id) === CARTOES.length - 1;
    const avancar = botao(c.avancar || 'Revelar próximo acontecimento', () => {
      if (ultimo) { E.concluirLinha(progresso, CARTOES); salvar(); ir('completa'); return; }
      const novo = E.revelar(progresso, CARTOES); salvar();
      if (novo) ir(progresso.aberturas.includes(novo.periodo) ? 'observar' : 'abertura', { foco: novo.id });
    }, 'principal');
    avancar.id = 'btAvancar';
    linha(botao('Reler o cartão', () => ir('ler', { mover: false })), botaoOuvir(c.pergunta.retorno), avancar);
  } else if (passo === 'completa') {
    titulo('Linha completa, de 1822 a 1889');
    corpo.append(paragrafo('Ande em volta da linha. Os arcos numerados ligam acontecimentos. Explique uma conexão ao seu grupo.'), el('h3', { textContent: 'Conexões' }));
    corpo.append(el('ol', { className: 'conexoes' }, ...CONEXOES.map(k => el('li', {}, el('strong', { textContent: `${cartao(k.de).data} ${cartao(k.de).titulo} → ${cartao(k.para).data} ${cartao(k.para).titulo}. ` }), k.texto))));
    corpo.append(el('h3', { textContent: 'Revisão' }));
    CARTOES.forEach(q => corpo.append(el('details', {}, el('summary', { textContent: `${q.data} · ${q.titulo}` }), paragrafo(q.pergunta.texto), paragrafo(q.pergunta.opcoes[0].t, 'certa'), paragrafo(q.pergunta.retorno), botao('Abrir este cartão', () => ir('ler', { foco: q.id })))));
    corpo.append(paragrafo(AVISOS.escala + ' ' + AVISOS.colagens, 'nota'));
  }
  if (antigo && passo !== 'ler') linha(botao('Voltar ao cartão atual', retomar));
  folha.hidden = false; corpo.scrollTop = 0;
  $('btReabrir').hidden = true;
}

function comparador(c) {
  const caixa = el('div', { className: 'comparador' });
  const alternar = botao(comparando ? 'Afastar os cartões' : 'Aproximar os cartões de 1850 e 1888', () => { comparando = !comparando; caixa.replaceWith(comparador(c)); });
  caixa.append(alternar);
  if (comparando) caixa.append(el('div', { className: 'lado-a-lado' }, ...c.comparar.map(id => { const q = cartao(id); return el('figure', {}, el('img', { src: `img/cenas/${q.cena}.webp`, alt: 'Colagem do cartão ' + q.titulo }), el('figcaption', {}, el('strong', { textContent: `${q.data} · ${q.titulo}. ` }), q.resumo)); })));
  return caixa;
}

function verDetalhe(c) {
  detalheVisto = true;
  $('balaoTitulo').textContent = c.detalhe.nome; $('balaoTexto').textContent = c.detalhe.texto; $('balao').hidden = false;
}
$('balaoFechar').onclick = () => { $('balao').hidden = true; };
$('alvo').onclick = () => verDetalhe(cartao(foco));

function escolher(c, i) {
  const qual = E.fase(progresso, c.id) === 'retomada' ? 'r' : 'p';
  const r = E.responder(progresso, CARTOES, c.id, i);
  if (!r) return;
  salvar();
  if (r.certo) { ultimaPista = ''; $('balao').hidden = true; ir('retorno', { mover: false }); return; }
  erradas.add(qual + i); ultimaPista = r.texto;
  if (r.entrouRetomada) ultimaPista = r.texto + ' Agora veja uma explicação e responda a uma pergunta mais curta.';
  desenhar();
  $('corpo').querySelector(r.entrouRetomada ? '.guiada' : '.aviso-erro')?.scrollIntoView({ block: 'nearest' });
}
function verPista(c) {
  recolhida = c.id;
  $('folha').hidden = true; $('btReabrir').hidden = false; $('btReabrir').textContent = 'Voltar à pergunta';
  verDetalhe(c);
  $('balaoTitulo').textContent = 'Pista: ' + c.detalhe.nome;
  $('balaoTexto').textContent = (ultimaPista ? ultimaPista + ' ' : '') + c.detalhe.texto + ' Você também pode reler o cartão.';
  $('balaoReler').hidden = false;
  atualizarMaquete(); centrarImagem(); enquadrar(false);
}
$('balaoReler').onclick = () => { $('balao').hidden = true; ir('ler', { mover: false }); };
$('btReabrir').onclick = () => {
  $('balao').hidden = true; $('balaoReler').hidden = true;
  if (recolhida) { recolhida = null; desenhar(); } else { $('folha').hidden = false; $('btReabrir').hidden = true; }
  centrarImagem(); enquadrar(false);
};
$('btRecolher').onclick = () => { $('folha').hidden = true; $('btReabrir').hidden = false; $('btReabrir').textContent = 'Voltar ao cartão'; centrarImagem(); enquadrar(false); };

function salvar() { E.guardar(armazem, progresso); }

// ---------------- lista de cartões ----------------
function abrirLista() {
  const ul = $('listaCartoes'); ul.innerHTML = '';
  CARTOES.forEach(c => {
    const s = E.situacao(progresso, CARTOES, c.id);
    const aberto = s !== 'fechado' && progresso.aberturas.includes(c.periodo);
    const b = botao(aberto ? `${c.data} · ${c.titulo} (${s === 'concluido' ? 'concluído' : 'atual'})` : 'Aba fechada', () => {
      fecharPaineis();
      if (s === 'concluido') ir('ler', { foco: c.id }); else retomar();
    });
    b.disabled = !aberto;
    ul.append(el('li', {}, b));
  });
  fecharPaineis(); $('painelLista').hidden = false;
}
function fecharPaineis() { $('painelLista').hidden = true; $('painelAjustar').hidden = true; $('confirmar').hidden = true; }
$('btCartoes').onclick = () => { if ($('painelLista').hidden) abrirLista(); else fecharPaineis(); };
$('btAjustar').onclick = () => { const abrir = $('painelAjustar').hidden; fecharPaineis(); $('painelAjustar').hidden = !abrir; };
document.querySelectorAll('.fechar-painel').forEach(b => { b.onclick = fecharPaineis; });

// ---------------- ajustar ----------------
function ajuste(tipo, sentido) {
  if (pecaAberta) { if (tipo === 'tamanho') peca.fator = Math.max(0.4, Math.min(3, peca.fator * (sentido > 0 ? 1.15 : 1 / 1.15))); else peca.giro -= sentido * 15; aplicarPeca(); return; }
  if (tipo === 'tamanho') A.aumentar(ancora, sentido); else A.girar(ancora, sentido);
  aplicarAncora();
}
$('btMenos').onclick = () => ajuste('tamanho', -1);
$('btMais').onclick = () => ajuste('tamanho', 1);
$('btGiraEsq').onclick = () => ajuste('giro', 1);
$('btGiraDir').onclick = () => ajuste('giro', -1);
$('btRestaurar').onclick = () => { if (pecaAberta) { peca.fator = 1; peca.giro = 0; peca.inclina = 0; aplicarPeca(); } else { A.restaurar(ancora); aplicarAncora(); enquadrar(false); } };
$('btReposicionar').onclick = () => {
  fecharPaineis();
  if (ambiente === 'ra' || ambiente === 'sim') { A.reposicionar(ancora); soltarAncora(); atualizarSala(); }
  else mostrarMensagem('Na vista 3D não há superfície para escolher. Arraste a tela para mudar o ponto de vista.', 6000);
};
let guiando = 0;
function voltarAoAcontecimento() {
  fecharPaineis();
  if (passo === 'completa' || passo === 'abertura') retomar();
  else if (recolhida === null && $('folha').hidden) $('btReabrir').click();
  if (ambiente === 'tela') enquadrar(false); else guiando = 12;
}
$('btVoltar').onclick = voltarAoAcontecimento;
$('btSeta').onclick = voltarAoAcontecimento;
$('btPedirReinicio').onclick = () => { fecharPaineis(); $('confirmar').hidden = false; };
$('btInicioReiniciar').onclick = () => { $('confirmar').hidden = false; };
$('btCancelaReinicio').onclick = () => { $('confirmar').hidden = true; };
$('btConfirmaReinicio').onclick = () => {
  progresso = E.novoProgresso(); salvar(); fecharPaineis(); fecharPeca(); $('balao').hidden = true;
  maquete.reiniciar(); erradas = new Set(); ultimaPista = ''; detalheVisto = false;
  foco = CARTOES[0].id;
  if (ambiente === 'inicio') textoInicio(); else retomar();
  mostrarMensagem('Atividade reiniciada.', 3000);
};

// ---------------- inspecionar peça ----------------
let pecaAberta = false;
const peca = { giro: 0, inclina: 0, fator: 1 };
function abrirPeca(c) {
  const src = c.peca ? `img/pecas/${c.peca}.webp` : `img/cenas/${c.cena}.webp`;
  $('pecaFrente').src = src; $('pecaVerso').src = src; $('pecaFrente').alt = `${c.pecaNome}, do cartão ${c.titulo}`;
  $('pecaTitulo').textContent = `Inspecionar: ${c.pecaNome}`;
  Object.assign(peca, { giro: 0, inclina: 0, fator: 1 }); pecaAberta = true; aplicarPeca();
  fecharPaineis(); $('balao').hidden = true; $('inspecao').hidden = false;
}
function aplicarPeca() {
  $('peca3d').style.transform = `scale(${peca.fator}) rotateX(${peca.inclina}deg) rotateY(${peca.giro}deg)`;
  $('pecaValores').textContent = `Peça: ${Math.round(peca.fator * 100)}%, giro ${((peca.giro % 360) + 360) % 360}°. A linha do tempo não muda.`;
}
function fecharPeca() { pecaAberta = false; $('inspecao').hidden = true; }
$('pecaFechar').onclick = fecharPeca;
$('pecaMenos').onclick = () => ajuste('tamanho', -1);
$('pecaMais').onclick = () => ajuste('tamanho', 1);
$('pecaEsq').onclick = () => ajuste('giro', 1);
$('pecaDir').onclick = () => ajuste('giro', -1);
let arrasto = null;
$('pecaPalco').addEventListener('pointerdown', e => { arrasto = [e.clientX, e.clientY, peca.giro, peca.inclina]; try { $('pecaPalco').setPointerCapture(e.pointerId); } catch { /* sem captura */ } });
$('pecaPalco').addEventListener('pointermove', e => { if (!arrasto) return; peca.giro = Math.round(arrasto[2] + (e.clientX - arrasto[0]) * 0.5); peca.inclina = Math.max(-40, Math.min(40, arrasto[3] - (e.clientY - arrasto[1]) * 0.3)); aplicarPeca(); });
for (const ev of ['pointerup', 'pointercancel']) $('pecaPalco').addEventListener(ev, () => { arrasto = null; });

// ---------------- toque nos marcadores ----------------
const raio = new THREE.Raycaster();
function tocarRaio() {
  if (passo === 'responder') return;
  maquete.grupo.updateMatrixWorld(true);
  const alvos = maquete.marcadores.filter(m => m.g.visible).map(m => m.alvo);
  const achado = raio.intersectObjects(alvos, false)[0];
  if (!achado) return;
  const id = achado.object.userData.cartao, s = E.situacao(progresso, CARTOES, id);
  if (s === 'fechado') mostrarMensagem('Aba fechada. Responda à pergunta do cartão atual para abrir o próximo.', 4000);
  else if (s === 'concluido') ir('ler', { foco: id });
  else retomar();
}
let toque = null;
$('palco').addEventListener('pointerdown', e => { toque = [e.clientX, e.clientY]; });
$('palco').addEventListener('pointerup', e => {
  if (!toque || Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) > 8 || ambiente === 'inicio') return;
  camera.updateMatrixWorld();
  raio.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), camera);
  tocarRaio();
});

// ---------------- mensagens e estado na sala ----------------
function mostrarMensagem(texto, tempo = 0) {
  const m = $('mensagem'); m.textContent = texto; m.hidden = !texto;
  clearTimeout(mostrarMensagem.t); if (tempo) mostrarMensagem.t = setTimeout(() => { m.hidden = true; }, tempo);
}
$('mensagem').onclick = () => mostrarMensagem('');
let faseMostrada = '';
function atualizarSala() {
  const naSala = ambiente === 'ra' || ambiente === 'sim';
  aplicarAncora();
  const chave = ambiente + ancora.fase;
  if (chave === faseMostrada) return;
  faseMostrada = chave;
  const colocando = naSala && ancora.fase !== 'fixada';
  $('posicionar').hidden = !colocando;
  $('btFixar').hidden = !(naSala && ancora.fase === 'previa');
  $('instrucao').textContent = !colocando ? ''
    : ancora.fase === 'perdida' ? 'Aponte novamente para a superfície'
      : ancora.fase === 'procurando' ? 'Aponte para o chão ou para uma carteira e mova o celular devagar'
        : 'Mova o celular para ajustar o lugar. A seta mostra para onde a linha vai crescer. Em "Ajustar" você muda o tamanho e o giro.';
  document.body.classList.toggle('colocando', colocando);
}

// ---------------- entrar e sair ----------------
function textoInicio() {
  const n = progresso.concluidos.length;
  $('retomada').textContent = n ? `Há uma atividade guardada neste aparelho: ${n} de ${CARTOES.length} perguntas concluídas.` : 'A atividade começa no cartão da Independência, em 1822.';
  $('btInicioReiniciar').hidden = !n;
}
function modoEscolhido() { return document.querySelector('input[name=modo]:checked').value; }
function comecar(qual) {
  const modo = modoEscolhido();
  if (modo !== ancora.modo) { ancora.modo = modo; A.restaurar(ancora); }
  ambiente = qual; faseMostrada = '';
  document.body.dataset.ambiente = qual;
  $('inicio').hidden = true; $('hud').hidden = false;
  mesaSimulada.visible = qual === 'sim';
  orbita.enabled = qual !== 'ra';
  $('btSairRA').hidden = qual === 'tela';
  $('btReposicionar').disabled = qual === 'tela';
  $('seloSim').hidden = qual !== 'sim';
  if (qual !== 'tela') { A.reposicionar(ancora); maquete.reiniciar(); }
  if (qual === 'sim') { const L = A.comprimento(ancora); camera.position.set(0, L * 1.05, L * 1.25); orbita.target.set(0, 0, 0); orbita.update(); }
  const [p, id] = passoAtual();
  aplicarAncora(); ir(p, { foco: id, mover: false });
  atualizarSala(); centrarImagem(); enquadrar(true);
  setTimeout(() => enquadrar(true), 80);
}
$('btTela').onclick = () => comecar('tela');
$('btSairRA').onclick = () => { if (ambiente === 'ra') renderer.xr.getSession()?.end(); else comecar('tela'); };

// ---------------- Realidade Aumentada (WebXR) ----------------
let temRA = false;
(async () => {
  try { temRA = !!(navigator.xr && isSecureContext && await navigator.xr.isSessionSupported('immersive-ar')); } catch { temRA = false; }
  $('suporte').textContent = temRA || SIMULAR ? 'Este aparelho informa que aceita Realidade Aumentada.'
    : 'Este aparelho ou navegador não aceita a Realidade Aumentada desta atividade (é preciso Chrome em Android compatível). Você pode fazer a mesma atividade em 3D na tela.';
})();
let fonteHit = null, ultimoHit = null, ancoraXR = null, pedidoFixar = false, geracao = 0;
function soltarAncora() { geracao++; try { ancoraXR?.delete(); } catch { /* já removida */ } ancoraXR = null; pedidoFixar = false; }

$('btRA').onclick = async () => {
  if (SIMULAR) { comecar('sim'); return; }
  if (!temRA) { comecar('tela'); mostrarMensagem('A Realidade Aumentada não está disponível neste aparelho. A mesma atividade foi aberta em 3D na tela, com o mesmo progresso.', 12000); return; }
  let sessao;
  try {
    sessao = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'dom-overlay'], optionalFeatures: ['anchors'], domOverlay: { root: $('interface') } });
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sessao);
    const visor = await sessao.requestReferenceSpace('viewer');
    fonteHit = await sessao.requestHitTestSource({ space: visor });
    sessao.addEventListener('end', () => { fonteHit = null; soltarAncora(); camera.fov = 42; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); comecar('tela'); });
    sessao.addEventListener('select', ev => {
      if (ancora.fase !== 'fixada') return;
      const pose = ev.frame.getPose(ev.inputSource.targetRaySpace, renderer.xr.getReferenceSpace()); if (!pose) return;
      const m = new THREE.Matrix4().fromArray(pose.transform.matrix);
      raio.ray.origin.setFromMatrixPosition(m); raio.ray.direction.set(0, 0, -1).transformDirection(m); tocarRaio();
    });
    camera.clearViewOffset(); camera.zoom = 1;
    comecar('ra');
  } catch (e) {
    console.warn(e);
    sessao?.end().catch(() => {});
    comecar('tela');
    mostrarMensagem(`Não consegui abrir a câmera para a Realidade Aumentada (código: ${e.name}). A mesma atividade está em 3D na tela, com o mesmo progresso.`, 14000);
  }
};
$('btFixar').onclick = () => {
  if (ancora.fase !== 'previa') return;
  if (ambiente === 'ra') pedidoFixar = true; else concluirFixacao();
};
function concluirFixacao() {
  if (!A.fixar(ancora)) return;
  maquete.reiniciar(); atualizarMaquete(); atualizarSala();
}
// toques nos controles não valem como toque na sala
$('interface').addEventListener('beforexrselect', e => { if (e.target !== $('interface') && e.target !== $('hud')) e.preventDefault(); });

const matriz = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), eixoY = new THREE.Vector3();
const rumoPara = (p, olho) => Math.atan2(olho.x - p.x, olho.z - p.z);
function quadroXR(frame) {
  const ref = renderer.xr.getReferenceSpace(), pose = frame.getViewerPose(ref);
  const visivel = frame.session.visibilityState !== 'hidden';
  let ok = !!pose && !pose.emulatedPosition && visivel;
  let poseAncora = null;
  if (ancoraXR) { poseAncora = frame.getPose(ancoraXR.anchorSpace, ref); if (!poseAncora) ok = false; }
  A.rastreio(ancora, ok);
  if (ok && poseAncora && ancora.fase === 'fixada') ancora.posicao = [poseAncora.transform.position.x, poseAncora.transform.position.y, poseAncora.transform.position.z];
  if (ok && fonteHit && (ancora.fase === 'procurando' || ancora.fase === 'previa')) {
    const hit = frame.getHitTestResults(fonteHit)[0], h = hit?.getPose(ref);
    let superficie = null;
    if (h) {
      matriz.fromArray(h.transform.matrix);
      eixoY.setFromMatrixColumn(matriz, 1);
      if (eixoY.y > 0.9) { // só superfícies horizontais
        v1.setFromMatrixPosition(matriz); v2.set(pose.transform.position.x, pose.transform.position.y, pose.transform.position.z);
        superficie = { posicao: v1.toArray(), rumo: rumoPara(v1, v2) };
      }
    }
    ultimoHit = superficie ? hit : null;
    A.superficie(ancora, superficie);
    if (pedidoFixar && ancora.fase === 'previa') {
      pedidoFixar = false;
      const minha = ++geracao;
      ultimoHit?.createAnchor?.().then(a => { if (minha === geracao) ancoraXR = a; else a.delete(); }).catch(() => { /* sem âncora: a posição fica no sistema de coordenadas da sala */ });
      concluirFixacao();
    }
  }
  atualizarSala();
}
// ensaio da RA no computador: a "superfície" é o chão virtual no centro da tela
const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
window.sim = { perdido: false, perder(sim) { this.perdido = sim; } };
function quadroSim() {
  A.rastreio(ancora, !window.sim.perdido);
  if (ancora.fase === 'procurando' || ancora.fase === 'previa') {
    raio.setFromCamera(new THREE.Vector2(0, 0), camera);
    const p = raio.ray.intersectPlane(plano, v1);
    A.superficie(ancora, p && p.length() < 2.8 ? { posicao: p.toArray(), rumo: rumoPara(p, camera.position) } : null);
  }
  atualizarSala();
}

// ---------------- elementos presos à maquete: detalhe e seta de direção ----------------
const mundo = new THREE.Vector3();
function posicionarGuias(dt) {
  const alvo = $('alvo'), seta = $('btSeta');
  const cam = ambiente === 'ra' ? (renderer.xr.getCamera().cameras[0] || camera) : camera;
  const prontaNaSala = ambiente === 'tela' || ancora.fase === 'fixada';
  const comCartao = prontaNaSala && passo !== 'abertura' && passo !== 'completa' && !pecaAberta && ambiente !== 'inicio';
  maquete.grupo.updateMatrixWorld(true);
  // o botão do detalhe aparece na leitura e na pista, para não cobrir a pergunta
  const p = comCartao && maquete.grupo.visible && (passo === 'observar' || passo === 'ler' || recolhida) ? maquete.pontoDetalhe(cartao(foco), mundo) : null;
  let visivel = false;
  if (p) {
    p.project(cam);
    const x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight;
    const topoFolha = $('folha').hidden || folhaAoLado() ? innerHeight : $('folha').getBoundingClientRect().top;
    visivel = p.z < 1 && x > 20 && x < innerWidth - 20 && y > $('topo').getBoundingClientRect().bottom && y < topoFolha - 8;
    if (visivel) alvo.style.transform = `translate(${Math.round(x - 24)}px, ${Math.round(y - 24)}px)`;
  }
  alvo.hidden = !visivel;
  alvo.setAttribute('aria-label', 'Tocar no detalhe: ' + cartao(foco).detalhe.nome);
  // seta que indica onde está o cartão ativo quando ele sai do enquadramento
  let fora = false;
  if (comCartao && maquete.grupo.visible) {
    maquete.ativo.getWorldPosition(mundo); mundo.y += 0.1 * A.comprimento(ancora);
    const noEspacoCamera = mundo.clone().applyMatrix4(cam.matrixWorldInverse);
    const q = mundo.project(cam);
    fora = noEspacoCamera.z > 0 || Math.abs(q.x) > 0.95 || q.y > 0.95 || q.y < -0.9;
    if (fora) {
      const ang = Math.atan2(noEspacoCamera.y, noEspacoCamera.x);
      $('setaIcone').style.transform = `rotate(${-ang}rad)`;
    }
  }
  seta.hidden = !fora;
  if (guiando > 0) { guiando -= dt; seta.classList.add('guiando'); if (!fora) { guiando = 0; mostrarMensagem('O cartão ativo está na tela.', 2000); } } else seta.classList.remove('guiando');
}

// ---------------- laço ----------------
let anterior = 0;
renderer.setAnimationLoop((tempo, frame) => {
  const dt = Math.min(0.1, Math.max(0, (tempo - anterior) / 1000)); anterior = tempo;
  if (ambiente === 'ra' && frame) quadroXR(frame);
  else if (ambiente === 'sim') quadroSim();
  if (voo && ambiente === 'tela') {
    voo.t = Math.min(1, voo.t + dt / 0.8); const k = voo.t * voo.t * (3 - 2 * voo.t);
    camera.position.lerpVectors(voo.p0, voo.p1, k); orbita.target.lerpVectors(voo.a0, voo.a1, k); if (voo.t >= 1) voo = null;
  }
  // na sala, a linha só se desenrola depois de fixada
  if (ambiente === 'tela' || ancora.fase === 'fixada') maquete.animar(dt, PARADO);
  if (ambiente !== 'ra') orbita.update();
  renderer.render(cena, camera);
  if (ambiente !== 'inicio') posicionarGuias(dt);
});

document.title = TITULO;
$('creditos').textContent = CREDITOS + ' ' + AVISOS.colagens;
textoInicio();
window.appPronto = true;
ligarChromebook({ camera, orbita, ativo: () => ambiente === 'tela', parar: () => { voo = null; }, recentrar: () => enquadrar(false),
  esconder: ['#btRA', '#inicio fieldset', '#suporte', '#btReposicionar'], principal: '#btTela', rotulo: 'Começar neste Chromebook' });
// usado apenas nos testes do computador
window.linha = { get progresso() { return progresso; }, ancora, maquete, camera, get passo() { return passo; }, get foco() { return foco; }, get ambiente() { return ambiente; }, renderer, peca, cena,
  adiantar(s) { for (let i = 0; i < s * 20; i++) maquete.animar(0.05); } };
