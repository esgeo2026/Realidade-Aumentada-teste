// Modo Chromebook: tela larga, teclado e mouse. Este arquivo é igual nas partes 3, 4 e 5.
// Liga sozinho em um Chromebook. Em outro computador, use ?chromebook=1 no endereço (?chromebook=0 desliga).
import * as THREE from 'three';

export function modoChromebook() {
  const pedido = new URLSearchParams(location.search).get('chromebook');
  if (pedido === '1') return true;
  if (pedido === '0') return false;
  return /\bCrOS\b/.test(navigator.userAgent);
}

const CSS = `
body.chromebook button, body.chromebook select, body.chromebook summary { cursor:pointer; }
body.chromebook button:disabled { cursor:default; }
body.chromebook button:hover:not(:disabled) { filter:brightness(.94); }
body.chromebook :focus-visible { outline:4px solid #0a6cd6 !important; outline-offset:2px; }
body.chromebook #cbBarra { position:fixed; left:8px; bottom:8px; display:flex; gap:8px; z-index:30; pointer-events:auto; }
body.chromebook #cbBarra button, body.chromebook #cbAjuda button { min-height:44px; padding:6px 14px; border:2px solid #14213d; border-radius:8px; background:#fff; color:#14213d; font:700 15px system-ui,Arial,sans-serif; box-shadow:0 2px 6px rgba(0,0,0,.3); }
body.chromebook #cbAjuda { position:fixed; left:8px; bottom:62px; width:min(430px,calc(100vw - 16px)); max-height:70vh; overflow:auto; z-index:31; pointer-events:auto; background:#fff; color:#14213d; border:3px solid #14213d; border-radius:12px; padding:12px 14px; font:15px/1.4 system-ui,Arial,sans-serif; box-shadow:0 8px 26px rgba(0,0,0,.4); }
body.chromebook #cbAjuda h2 { margin:0 0 8px; font-size:17px; }
body.chromebook #cbAjuda dl { display:grid; grid-template-columns:auto 1fr; gap:6px 12px; margin:0 0 10px; }
body.chromebook #cbAjuda dt { font-weight:700; white-space:nowrap; }
body.chromebook #cbAjuda dd { margin:0; }
@media (min-width:1000px) and (orientation:landscape) {
  body.chromebook #corpo, body.chromebook #infoTexto { font-size:1.04rem; }
  body.chromebook .capa { max-width:640px; }
}`;

// opcoes: camera, orbita, ativo() (true quando a vista 3D da tela está em uso), parar() (interrompe o movimento
// automático da câmera), recentrar(), esconder (seletores), principal (botão que começa a atividade) e rotulo.
export function ligarChromebook({ camera, orbita, ativo, parar, recentrar, esconder = [], principal, rotulo }) {
  if (!modoChromebook()) return false;
  document.body.classList.add('chromebook');
  const estilo = document.createElement('style');
  estilo.textContent = CSS + (esconder.length ? `\n${esconder.map(s => 'body.chromebook ' + s).join(', ')} { display:none !important; }` : '');
  document.head.append(estilo);
  const comecar = principal && document.querySelector(principal);
  if (comecar) { comecar.classList.add('principal'); if (rotulo) comecar.textContent = rotulo; }

  const deslocamento = new THREE.Vector3(), esfera = new THREE.Spherical();
  function mover(giro, inclinacao, zoom) {
    parar?.();
    deslocamento.copy(camera.position).sub(orbita.target); esfera.setFromVector3(deslocamento);
    esfera.theta += giro;
    esfera.phi = Math.max(0.05, Math.min(orbita.maxPolarAngle, esfera.phi + inclinacao));
    esfera.radius = Math.max(orbita.minDistance, Math.min(orbita.maxDistance, esfera.radius * zoom));
    camera.position.copy(orbita.target).add(deslocamento.setFromSpherical(esfera));
    camera.lookAt(orbita.target); orbita.update();
  }

  const barra = document.createElement('div'); barra.id = 'cbBarra';
  const ajuda = document.createElement('div'); ajuda.id = 'cbAjuda'; ajuda.hidden = true; ajuda.setAttribute('role', 'dialog'); ajuda.setAttribute('aria-label', 'Teclado e mouse');
  ajuda.innerHTML = '<h2>Teclado e mouse</h2><dl><dt>Arrastar</dt><dd>gira a maquete</dd><dt>Roda ou dois dedos</dt><dd>aproxima e afasta</dd><dt>Setas ← →</dt><dd>giram a visão</dd><dt>Setas ↑ ↓</dt><dd>olham mais de cima ou mais de lado</dd><dt>Teclas + e −</dt><dd>aproximam e afastam</dd><dt>Tecla 0</dt><dd>volta à visão inicial</dd><dt>Tab e Enter</dt><dd>escolhem e acionam botões</dd><dt>Tecla F</dt><dd>tela cheia</dd><dt>Esc</dt><dd>fecha esta ajuda ou sai da tela cheia</dd></dl>';
  const botao = (texto, acao) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.addEventListener('click', acao); return b; };
  const telaCheia = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else document.documentElement.requestFullscreen?.().catch(() => { /* o aparelho não permitiu */ });
  };
  const mostrarAjuda = sim => { ajuda.hidden = !sim; };
  barra.append(botao('Teclado e mouse', () => mostrarAjuda(ajuda.hidden)), botao('Tela cheia', telaCheia));
  ajuda.append(botao('Fechar a ajuda', () => mostrarAjuda(false)));
  // dentro de #interface, os controles continuam visíveis na tela cheia
  (document.getElementById('interface') || document.body).append(barra, ajuda);

  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const alvo = e.target;
    // quem está escrevendo ou ajustando um controle não move a maquete
    if (alvo instanceof Element && (alvo.closest('input, textarea, select') || alvo.isContentEditable)) return;
    if (e.key === 'Escape') { mostrarAjuda(false); return; }
    if (e.key === 'f' || e.key === 'F') { telaCheia(); return; }
    if (e.key === '?') { mostrarAjuda(ajuda.hidden); return; }
    if (!ativo()) return;
    const passo = Math.PI / 18;
    const acao = {
      ArrowLeft: () => mover(-passo, 0, 1), ArrowRight: () => mover(passo, 0, 1),
      ArrowUp: () => mover(0, -passo, 1), ArrowDown: () => mover(0, passo, 1),
      '+': () => mover(0, 0, 0.87), '=': () => mover(0, 0, 0.87), '-': () => mover(0, 0, 1.15), '_': () => mover(0, 0, 1.15),
      0: () => recentrar(),
    }[e.key];
    if (acao) { e.preventDefault(); acao(); }
  });
  return true;
}
