// RA com a câmera parada (Chromebook): a webcam fica de fundo e a maquete é ajustada à mão sobre a carteira.
// Sem cartão impresso. Não acompanha o movimento do aparelho nem esconde a maquete atrás de pessoas ou objetos.
import * as THREE from 'three';
import { abrirCameraFixa, suportaCamera, LIMITES } from './ra-camera-fixa.js';
import { modoChromebook } from './chromebook.js';

const FOLGA = 0.036; // mesma folga que o módulo usa entre a base e o plano

export function ligarCameraCidade({ renderer, camera, cena, mesa, base, palco, $, aoEntrar, aoSair, avisar, proporcao }) {
  const botao = $('btCamera');
  if (!suportaCamera()) return null;
  botao.hidden = false;
  let api = null, envoltorio = null, abrindo = false, toque = null;
  const painel = $('painelCamera'), corpo = $('camCorpo');
  const aparelho = modoChromebook() ? 'Chromebook' : 'celular', onde = modoChromebook() ? 'carteira' : 'mesa';

  // põe a maquete em um grupo de largura 1, com a base no plano da mesa
  function embrulhar() {
    mesa.position.set(0, 0, 0); mesa.rotation.set(0, 0, 0); mesa.scale.setScalar(1); mesa.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(base);
    const tam = caixa.getSize(new THREE.Vector3()), centro = caixa.getCenter(new THREE.Vector3());
    const s = 1 / Math.max(tam.x, tam.z);
    envoltorio = new THREE.Group(); cena.add(envoltorio); envoltorio.add(mesa);
    mesa.scale.setScalar(s); mesa.position.set(-centro.x * s, -FOLGA - caixa.min.y * s, -centro.z * s);
  }
  function desembrulhar() {
    cena.add(mesa); mesa.position.set(0, 0, 0); mesa.scale.setScalar(1); envoltorio.removeFromParent(); envoltorio = null;
  }

  const criar = (marca, texto, classe) => { const e = document.createElement(marca); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };
  const linha = (...filhos) => { const d = criar('div', '', 'linha'); d.append(...filhos); return d; };
  function botaoDe(texto, acao, marcado) {
    const b = criar('button', texto); b.type = 'button'; b.addEventListener('click', acao);
    if (marcado !== undefined) b.setAttribute('aria-pressed', marcado);
    return b;
  }
  function controle(texto, campo, faixa, passo) {
    const r = criar('label', '', 'ajuste'), i = document.createElement('input');
    i.type = 'range'; i.min = faixa[0]; i.max = faixa[1]; i.step = passo; i.value = api.ajuste[campo];
    i.addEventListener('input', () => api.aplicar({ [campo]: +i.value }));
    r.append(criar('span', texto), i); return r;
  }

  async function mostrarPasso(n) {
    api.passo(n);
    painel.hidden = n === 0; $('barra').hidden = n !== 0;
    if (n !== 0) $('cartaoInfo').hidden = true;
    corpo.textContent = '';
    if (n === 1) {
      $('camTitulo').textContent = 'Passo 1 de 3: câmera';
      const lista = await api.cameras(), atual = api.cameraAtual()?.deviceId;
      if (!api || api.passoAtual !== 1) return;
      corpo.textContent = '';
      corpo.append(criar('p', `Apoie o ${aparelho} e não mexa mais nele. Escolha a câmera que mostra a ${onde}.`));
      const cams = linha(...lista.map((c, i) => botaoDe(c.rotulo || 'Câmera ' + (i + 1), async () => { if (await api.usarCamera(c.deviceId)) mostrarPasso(1); }, c.deviceId === atual)));
      cams.classList.add('coluna');
      corpo.append(cams,
        linha(
          botaoDe('Espelhar', () => { api.espelhar(!api.espelhado()); mostrarPasso(1); }, api.espelhado())),
        linha(botaoDe('Sair da câmera', sair), botaoDe('Próximo', () => mostrarPasso(2))));
    } else if (n === 2) {
      $('camTitulo').textContent = 'Passo 2 de 3: alinhe a grade';
      corpo.append(criar('p', `Ajuste até a grade parecer deitada sobre a ${onde}.`),
        controle('Altura da câmera', 'altura', LIMITES.altura, 0.05), controle('Inclinação', 'inclinacao', LIMITES.inclinacao, 1),
        controle('Abertura da lente', 'fov', LIMITES.fov, 1), controle('Nível', 'nivel', LIMITES.nivel, 0.5),
        linha(botaoDe('Voltar', () => mostrarPasso(1)), botaoDe('Próximo', () => mostrarPasso(3))));
    } else if (n === 3) {
      $('camTitulo').textContent = 'Passo 3 de 3: posicione a cidade';
      corpo.append(criar('p', 'Toque na imagem no lugar onde a cidade deve ficar.'),
        linha(botaoDe('Girar', () => api.girar(1)), botaoDe('Menor', () => api.tamanho(-1)), botaoDe('Maior', () => api.tamanho(1))),
        linha(botaoDe('Voltar', () => mostrarPasso(2)), botaoDe('Pronto', () => mostrarPasso(0))));
    }
  }

  async function abrir() {
    if (api || abrindo || !window.maquetePronta) return;
    abrindo = true; botao.disabled = true; avisar('Abrindo a câmera. Permita o uso quando o navegador perguntar.');
    aoEntrar(); embrulhar();
    renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
    let falha = '';
    api = await abrirCameraFixa({
      raiz: palco, camera, cena, maquete: { grupo: envoltorio }, preferir: 'mundo', superficie: 'mesa',
      aoErro: m => { falha = m; avisar(m, 12000); }, aoAviso: m => avisar(m, 7000),
      aoParar: () => { sair(); avisar('A câmera parou. A cidade continua em 3D na tela.', 9000); },
    });
    abrindo = false; botao.disabled = false;
    if (!api) { restaurar(); avisar(falha || 'Não consegui abrir a câmera.', 12000); return; }
    if (api.ajuste.superficie !== 'mesa') api.aplicar({ superficie: 'mesa' });
    avisar(api.aviso || '', api.aviso ? 7000 : 0);
    mostrarPasso(1);
  }
  function restaurar() { desembrulhar(); renderer.setPixelRatio(proporcao()); aoSair(); }
  function sair() {
    if (!api) return;
    api.sair(); api = null; painel.hidden = true; $('barra').hidden = false; restaurar();
  }

  botao.addEventListener('click', abrir);
  $('btReajustar').addEventListener('click', () => { if (api) { api.reajustar(); mostrarPasso(1); } });
  palco.addEventListener('pointerdown', e => { toque = [e.clientX, e.clientY]; });
  palco.addEventListener('pointerup', e => {
    if (api && api.passoAtual === 3 && toque && Math.hypot(e.clientX - toque[0], e.clientY - toque[1]) < 10) {
      if (!api.poserNoPonto(e.clientX, e.clientY)) avisar(`Toque mais abaixo, sobre a ${onde}.`, 4000);
    }
  });

  return {
    sair, girar: s => api?.girar(s), tamanho: s => api?.tamanho(s),
    get visivel() { return !!envoltorio?.visible; }, get calibrando() { return !!api && api.passoAtual !== 0; }, get api() { return api; },
  };
}
