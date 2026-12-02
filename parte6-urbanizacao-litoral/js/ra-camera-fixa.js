// Degrau 2 da RA: "câmera parada". Vídeo da webcam ao fundo, maquete 3D por cima.
// Sem rastreamento e sem oclusão: o plano da mesa ou do chão é ajustado à mão (altura, inclinação, campo de visão, nível).
// Não tem laço próprio: o app desenha com o renderer e a câmera que este módulo posiciona.
// Só o <video> é espelhado (CSS). O canvas 3D nunca é espelhado, então os textos da maquete ficam legíveis.
import * as THREE from 'three';
import * as A from './ancora.js';

export const CHAVE_AJUSTE = 'ra-litoral-camera-v1';
const GRAUS = Math.PI / 180;
export const LIMITES = { altura: [0.1, 2.5], inclinacao: [0, 45], fov: [35, 65], nivel: [-10, 10], distanciaMax: 40 };
const ELEVACAO_BASE = 0.036; // a base da maquete fica um pouco abaixo da origem (igual ao app)
const FPS_MINIMO = 24, JANELA_FPS_MS = 5000;

const limitar = (v, [a, b]) => Math.max(a, Math.min(b, v));
const numero = (v, padrao) => (typeof v === 'number' && isFinite(v) ? v : padrao);

// ---------------- ajuste ----------------
export function ajustePadrao(superficie = 'mesa') {
  const chao = superficie === 'chao';
  const altura = chao ? 0.75 : 0.30, inclinacao = 20;
  return {
    superficie: chao ? 'chao' : 'mesa', altura, inclinacao, fov: 48,
    posicao: [0, -Math.round(altura / Math.tan(inclinacao * GRAUS) * 100) / 100],
    giro: 0, fator: 1, deviceId: null, espelho: false, nivel: 0,
  };
}

// Valida e completa um ajuste (guardado ou recebido). Nunca devolve campo desconhecido.
export function normalizarAjuste(bruto, base) {
  const b = bruto && typeof bruto === 'object' ? bruto : {};
  const sup = b.superficie === 'chao' || b.superficie === 'mesa' ? b.superficie : (base?.superficie || 'mesa');
  const p = base || ajustePadrao(sup);
  const pos = Array.isArray(b.posicao) && b.posicao.length === 2 && b.posicao.every(n => typeof n === 'number' && isFinite(n))
    ? [limitar(b.posicao[0], [-LIMITES.distanciaMax, LIMITES.distanciaMax]), limitar(b.posicao[1], [-LIMITES.distanciaMax, LIMITES.distanciaMax])] : p.posicao.slice();
  return {
    superficie: sup,
    altura: limitar(numero(b.altura, p.altura), LIMITES.altura),
    inclinacao: limitar(numero(b.inclinacao, p.inclinacao), LIMITES.inclinacao),
    fov: limitar(numero(b.fov, p.fov), LIMITES.fov),
    posicao: pos,
    giro: ((numero(b.giro, p.giro) % 360) + 360) % 360,
    fator: limitar(numero(b.fator, p.fator), [A.MINIMO, A.MAXIMO]),
    deviceId: typeof b.deviceId === 'string' && b.deviceId.length < 300 ? b.deviceId : (b.deviceId === null ? null : p.deviceId),
    espelho: typeof b.espelho === 'boolean' ? b.espelho : p.espelho,
    nivel: limitar(numero(b.nivel, p.nivel), LIMITES.nivel),
  };
}

export function lerAjusteGuardado() {
  try { const t = localStorage.getItem(CHAVE_AJUSTE); return t ? normalizarAjuste(JSON.parse(t)) : null; } catch { return null; }
}
export function apagarAjusteGuardado() { try { localStorage.removeItem(CHAVE_AJUSTE); } catch { /* sem armazenamento */ } }
function guardarAjuste(a) { try { localStorage.setItem(CHAVE_AJUSTE, JSON.stringify(a)); return true; } catch { return false; } }

// ---------------- erros ----------------
export function explicarCamera(erro) {
  const nome = typeof erro === 'string' ? erro : erro?.name || '';
  if (nome === 'NotAllowedError' || nome === 'PermissionDeniedError' || nome === 'SecurityError')
    return 'A câmera está bloqueada. Clique no ícone da câmera na barra de endereço e permita. Se o colégio bloqueou a câmera, use a vista 3D.';
  if (nome === 'NotFoundError' || nome === 'DevicesNotFoundError') return 'Não encontrei câmera neste aparelho.';
  if (nome === 'NotReadableError' || nome === 'TrackStartError' || nome === 'AbortError')
    return 'A câmera está em uso por outra aba ou aplicativo (Meet, por exemplo). Feche e tente de novo.';
  if (nome === 'OverconstrainedError') return 'Esta câmera não aceitou o pedido. Tente outra câmera da lista.';
  if (nome === 'SemContextoSeguro') return 'A câmera só funciona em página segura (https ou localhost). Use o endereço publicado da atividade.';
  return 'Não consegui abrir a câmera' + (nome ? ` (código: ${nome})` : '') + '. Use a vista 3D.';
}

export function suportaCamera() {
  return !!(window.isSecureContext && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function');
}

// ---------------- câmeras ----------------
function frenteDoRotulo(rotulo = '') {
  if (/\b(back|rear|traseira|environment|world|mundo|tras)\b/i.test(rotulo)) return 'mundo';
  if (/\b(front|frontal|user|usu[aá]rio|selfie|turma|facetime)\b/i.test(rotulo)) return 'usuario';
  return 'desconhecida';
}
function frenteDasConfiguracoes(s, rotulo) {
  if (s?.facingMode === 'environment') return 'mundo';
  if (s?.facingMode === 'user') return 'usuario';
  return frenteDoRotulo(rotulo);
}
const VIDEO_BASE = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };

// ---------------- módulo ----------------
// raiz: div em tela cheia (o <video> entra como primeiro filho, atrás do canvas).
// aoErro(msg): falha ao abrir (a promessa então resolve com null). aoParar(): a câmera parou sozinha (faixa 'ended').
// aoAviso(msg) opcional: avisos curtos (queda para a câmera frontal, qualidade reduzida). O último fica em .aviso.
// preferir: 'mundo' (padrão) | 'usuario'. cena opcional: onde entra a grade (padrão: pai de maquete.grupo).
export async function abrirCameraFixa({ raiz, camera, maquete, cena, aoErro = () => {}, aoParar = () => {}, aoAviso, preferir = 'mundo', superficie }) {
  if (!suportaCamera()) { aoErro(explicarCamera(window.isSecureContext ? 'NotFoundError' : 'SemContextoSeguro')); return null; }

  const guardado = lerAjusteGuardado();
  const ajuste = guardado ? normalizarAjuste(guardado) : ajustePadrao(superficie || 'mesa');
  if (superficie && guardado && guardado.superficie !== superficie) Object.assign(ajuste, ajustePadrao(superficie), { deviceId: guardado.deviceId });

  // ---- abrir a câmera
  let stream = null, trilha = null, frente = 'desconhecida', aviso = null, saiu = false, parouSozinha = false;
  const frentes = new Map();           // deviceId -> frente conhecida
  const emitirAviso = msg => { aviso = msg; try { aoAviso?.(msg); } catch { /* ouvinte com defeito */ } };

  async function pedir(video) { return navigator.mediaDevices.getUserMedia({ video, audio: false }); }
  async function abrirPelaPreferencia() {
    const tentativas = [];
    if (ajuste.deviceId) tentativas.push({ rotulo: 'guardada', v: { ...VIDEO_BASE, deviceId: { exact: ajuste.deviceId } } });
    if (preferir === 'mundo') tentativas.push({ rotulo: 'mundo', v: { ...VIDEO_BASE, facingMode: { exact: 'environment' } } });
    tentativas.push({ rotulo: 'usuario', v: { ...VIDEO_BASE, facingMode: { ideal: 'user' } } });
    tentativas.push({ rotulo: 'qualquer', v: true });
    let ultimo = null, caiu = false;
    for (const t of tentativas) {
      try { const s = await pedir(t.v); return { s, caiu: caiu && preferir === 'mundo' && t.rotulo !== 'guardada' }; }
      catch (e) {
        ultimo = e;
        if (e?.name === 'NotAllowedError' || e?.name === 'SecurityError' || e?.name === 'NotReadableError' || e?.name === 'AbortError') throw e;
        if (t.rotulo === 'mundo') caiu = true;
      }
    }
    throw ultimo;
  }

  const video = document.createElement('video');
  video.muted = true; video.autoplay = true; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('aria-hidden', 'true');
  video.dataset.raCameraFixa = '1';
  video.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:0;background:#111';

  function usarFluxo(novo) {
    const antigo = stream;
    stream = novo; trilha = novo.getVideoTracks()[0];
    video.srcObject = novo;
    antigo?.getTracks().forEach(t => t.stop());
    trilha.addEventListener('ended', () => { if (!saiu && trilha && trilha.readyState === 'ended' && stream === novo) { parouSozinha = true; try { aoParar(); } catch { /* ouvinte */ } } });
    const cfg = trilha.getSettings?.() || {};
    frente = frenteDasConfiguracoes(cfg, trilha.label);
    if (cfg.deviceId) { ajuste.deviceId = cfg.deviceId; frentes.set(cfg.deviceId, frente); }
    // sem gesto o vídeo pode demorar a começar: não prende a abertura por mais de 2,5 s
    return Promise.race([video.play().catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  }

  try {
    const { s, caiu } = await abrirPelaPreferencia();
    await usarFluxo(s);
    if (caiu && frente !== 'mundo') emitirAviso('Usando a câmera da turma (Espelho de RA)');
  } catch (e) {
    aoErro(explicarCamera(e)); return null;
  }

  // ---- estado da cena virtual
  const antes = {
    pos: camera.position.clone(), quat: camera.quaternion.clone(), ordem: camera.rotation.order,
    fov: camera.fov, aspect: camera.aspect, near: camera.near, far: camera.far,
    g: { pos: maquete.grupo.position.clone(), esc: maquete.grupo.scale.clone(), rot: maquete.grupo.rotation.clone(), vis: maquete.grupo.visible },
    previa: maquete.previa ? maquete.previa.visible : undefined, conteudo: maquete.conteudo ? maquete.conteudo.visible : undefined,
  };
  const ancora = A.novaAncora(ajuste.superficie === 'chao' ? 'chao' : 'mesa');
  let leveLigadoPorMim = false, passoAtual = 1, gradeVisivel = true, grade = null;
  let espelho = ajuste.espelho;
  if (!(guardado && guardado.deviceId === ajuste.deviceId && typeof guardado.espelho === 'boolean')) espelho = frente === 'usuario';
  ajuste.espelho = espelho;

  const pai = () => cena || maquete.grupo.parent;
  function montarGrade() {
    if (grade) { grade.removeFromParent(); grade.geometry.dispose(); [].concat(grade.material).forEach(m => m.dispose()); grade = null; }
    const chao = ajuste.superficie === 'chao', celula = chao ? 0.5 : 0.1, n = chao ? 24 : 40;
    grade = new THREE.GridHelper(celula * n, n, 0xffd23f, 0xffffff);
    [].concat(grade.material).forEach(m => { m.transparent = true; m.opacity = 0.7; m.depthWrite = false; });
    grade.renderOrder = 1; grade.visible = gradeVisivel; grade.name = 'ra-camera-fixa-grade';
    pai()?.add(grade);
  }

  const raio = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), alvo = new THREE.Vector3();
  const tamanhoRaiz = () => { const r = raiz.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width || innerWidth, h: r.height || innerHeight }; };

  function aplicarCamera() {
    const { w, h } = tamanhoRaiz();
    camera.rotation.order = 'YXZ';
    camera.position.set(0, ajuste.altura, 0);
    camera.rotation.set(-ajuste.inclinacao * GRAUS, 0, ajuste.nivel * GRAUS);
    camera.fov = ajuste.fov; camera.aspect = w / h; camera.near = 0.01; camera.far = 80;
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  }
  function aplicarMaquete() {
    ancora.modo = ajuste.superficie === 'chao' ? 'chao' : 'mesa'; ancora.fator = ajuste.fator; ancora.giro = ajuste.giro;
    const g = maquete.grupo, L = A.comprimento(ancora);
    g.scale.setScalar(L); g.position.set(ajuste.posicao[0], ELEVACAO_BASE * L, ajuste.posicao[1]); g.rotation.set(0, ajuste.giro * GRAUS, 0);
    g.visible = passoAtual === 3 || passoAtual === 0;
    if (maquete.previa) maquete.previa.visible = false;
    if (maquete.conteudo) maquete.conteudo.visible = true;
  }
  function aplicarVideo() { video.style.transform = espelho ? 'scaleX(-1)' : ''; video.dataset.espelho = espelho ? '1' : '0'; }
  function tudo() { aplicarCamera(); aplicarMaquete(); aplicarVideo(); if (grade) grade.visible = gradeVisivel; }
  const guardar = () => { ajuste.espelho = espelho; return guardarAjuste(ajuste); };

  raiz.prepend(video);
  montarGrade();
  maquete.sombra?.(true);
  tudo(); guardar();

  const aoRedimensionar = () => { aplicarCamera(); };
  addEventListener('resize', aoRedimensionar);
  const obs = typeof ResizeObserver === 'function' ? new ResizeObserver(aoRedimensionar) : null; obs?.observe(raiz);

  // ---- desempenho: se a tela rodar abaixo de 24 quadros por segundo por 5 s, baixa a câmera para 640x480 e liga o modo leve
  let rafId = 0, quadros = 0, inicioJanela = performance.now(), baixou = false;
  function medir(agora) {
    rafId = requestAnimationFrame(medir);
    if (document.hidden) { quadros = 0; inicioJanela = agora; return; }
    quadros++;
    if (agora - inicioJanela >= JANELA_FPS_MS) {
      const fps = quadros / ((agora - inicioJanela) / 1000);
      quadros = 0; inicioJanela = agora;
      if (!baixou && fps < FPS_MINIMO) {
        baixou = true;
        trilha?.applyConstraints?.({ width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }).catch(() => {});
        if (maquete.leve) { maquete.leve(true); leveLigadoPorMim = true; }
        emitirAviso('A tela está devagar. Reduzi a qualidade da câmera para ajudar.');
      }
    }
  }
  rafId = requestAnimationFrame(medir);

  // ---- API
  async function listar() {
    let lista = [];
    try { lista = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'); } catch { /* sem lista */ }
    return lista.map((d, i) => ({
      deviceId: d.deviceId,
      rotulo: d.label || `Câmera ${i + 1}`,
      frente: frentes.get(d.deviceId) || (d.deviceId === ajuste.deviceId ? frente : frenteDoRotulo(d.label)),
    }));
  }

  const api = {
    ajuste,
    get aviso() { return aviso; },
    get video() { return video; },
    get grade() { return grade; },
    get passoAtual() { return passoAtual; },

    // Mescla campos (superficie, altura, inclinacao, fov, nivel, posicao, giro, fator) e reaplica. Trocar a superfície traz os valores dela.
    aplicar(novo = {}) {
      if (novo.superficie && novo.superficie !== ajuste.superficie && (novo.superficie === 'mesa' || novo.superficie === 'chao')) {
        const p = ajustePadrao(novo.superficie);
        Object.assign(ajuste, p, { deviceId: ajuste.deviceId, espelho: ajuste.espelho, nivel: ajuste.nivel });
        montarGrade();
      }
      const resto = { ...novo }; delete resto.superficie; delete resto.deviceId; delete resto.espelho;
      Object.assign(ajuste, normalizarAjuste({ ...ajuste, ...resto, superficie: ajuste.superficie }, ajuste));
      // espelho recebido aqui só restaura um ajuste (não troca o lado da maquete); para alternar use espelhar()
      if (typeof novo.espelho === 'boolean') espelho = novo.espelho;
      tudo(); guardar(); return ajuste;
    },
    passo(n) {
      passoAtual = n === 0 ? 0 : Math.max(1, Math.min(3, Math.round(n)));
      gradeVisivel = passoAtual !== 0; tudo(); return passoAtual;
    },
    // Põe a maquete no ponto do plano sob a posição da tela (coordenadas de cliente). false se o ponto não toca o chão.
    poserNoPonto(clientX, clientY) {
      const { l, t, w, h } = tamanhoRaiz();
      camera.updateMatrixWorld(true);
      raio.setFromCamera(new THREE.Vector2(((clientX - l) / w) * 2 - 1, -(((clientY - t) / h) * 2 - 1)), camera);
      const p = raio.ray.intersectPlane(plano, alvo);
      if (!p || p.length() > LIMITES.distanciaMax) return false;
      ajuste.posicao = [p.x, p.z]; aplicarMaquete(); guardar(); return true;
    },
    girar(sentido) { A.girar(ancora, sentido); ajuste.giro = ancora.giro; aplicarMaquete(); guardar(); return ajuste.giro; },
    tamanho(sentido) { A.aumentar(ancora, sentido); ajuste.fator = ancora.fator; aplicarMaquete(); guardar(); return ajuste.fator; },
    textoTamanho() { return A.textoTamanho(ancora); },
    reajustar() {
      const p = ajustePadrao(ajuste.superficie);
      Object.assign(ajuste, p, { deviceId: ajuste.deviceId, espelho });
      passoAtual = 1; gradeVisivel = true; tudo(); guardar(); return ajuste;
    },
    mostrarGrade(sim) { gradeVisivel = !!sim; if (grade) grade.visible = gradeVisivel; },
    // Liga ou desliga o espelho do vídeo. A maquete continua sobre o mesmo ponto da imagem: x, giro e nível trocam de sinal.
    espelhar(sim) {
      sim = !!sim;
      if (sim !== espelho) {
        espelho = sim;
        ajuste.posicao = [-ajuste.posicao[0], ajuste.posicao[1]];
        ajuste.giro = (360 - ajuste.giro) % 360; ajuste.nivel = -ajuste.nivel;
        tudo(); guardar();
      }
      return espelho;
    },
    espelhado() { return espelho; },
    nivel(graus) { ajuste.nivel = limitar(numero(graus, 0), LIMITES.nivel); aplicarCamera(); guardar(); return ajuste.nivel; },

    cameras: listar,
    cameraAtual() {
      if (!trilha) return null;
      return { deviceId: ajuste.deviceId, rotulo: trilha.label || 'Câmera', frente };
    },
    // Troca a câmera sem recarregar: a missão e a maquete ficam; a faixa antiga é parada; o espelho padrão da nova câmera vale.
    // Resolve true se trocou; em falha chama aoErro, mantém a câmera anterior e resolve false.
    async usarCamera(deviceId) {
      let novo;
      try { novo = await pedir({ ...VIDEO_BASE, deviceId: { exact: deviceId } }); }
      catch (e) { aoErro(explicarCamera(e)); return false; }
      if (saiu) { novo.getTracks().forEach(t => t.stop()); return false; }
      await usarFluxo(novo);
      ajuste.deviceId = trilha.getSettings?.().deviceId || deviceId; frentes.set(ajuste.deviceId, frente);
      espelho = frente === 'usuario';
      baixou = false; quadros = 0; inicioJanela = performance.now();
      api.passo(2); tudo(); guardar();
      return true;
    },
    // Miniatura ao vivo de uma câmera num <video> do chamador. Para a câmera em uso, reaproveita o fluxo (sem abrir de novo).
    // Devolve uma função que encerra a miniatura. Falha (rejeita) se o aparelho não deixar abrir duas câmeras.
    async miniatura(deviceId, elemento) {
      elemento.muted = true; elemento.playsInline = true;
      if (deviceId === ajuste.deviceId) { elemento.srcObject = stream; await elemento.play().catch(() => {}); return () => { elemento.srcObject = null; }; }
      const s = await pedir({ deviceId: { exact: deviceId }, width: { ideal: 320 }, height: { ideal: 180 }, frameRate: { ideal: 10 } });
      elemento.srcObject = s; await elemento.play().catch(() => {});
      return () => { s.getTracks().forEach(t => t.stop()); elemento.srcObject = null; };
    },

    sair() {
      if (saiu) return; saiu = true;
      cancelAnimationFrame(rafId); removeEventListener('resize', aoRedimensionar); obs?.disconnect();
      stream?.getTracks().forEach(t => t.stop()); video.srcObject = null; video.remove();
      if (grade) { grade.removeFromParent(); grade.geometry.dispose(); [].concat(grade.material).forEach(m => m.dispose()); grade = null; }
      maquete.sombra?.(false);
      if (leveLigadoPorMim) maquete.leve?.(false);
      guardar();
      camera.rotation.order = antes.ordem; camera.position.copy(antes.pos); camera.quaternion.copy(antes.quat);
      camera.fov = antes.fov; camera.aspect = antes.aspect; camera.near = antes.near; camera.far = antes.far; camera.updateProjectionMatrix();
      const g = maquete.grupo; g.position.copy(antes.g.pos); g.scale.copy(antes.g.esc); g.rotation.copy(antes.g.rot); g.visible = antes.g.vis;
      if (maquete.previa && antes.previa !== undefined) maquete.previa.visible = antes.previa;
      if (maquete.conteudo && antes.conteudo !== undefined) maquete.conteudo.visible = antes.conteudo;
      stream = null; trilha = null;
    },
    get parouSozinha() { return parouSozinha; },
  };
  return api;
}
