// RA na mesa pelo celular: a câmera reconhece a superfície (WebXR, Android com ARCore) e a cidade fica presa ao lugar.
// Sem cartão impresso. Nos aparelhos sem WebXR, fica a "RA com a câmera" (celular apoiado e ajuste à mão).
// Com ?simular=1 dá para ensaiar no computador, sem câmera.
import * as THREE from 'three';
import * as A from './ancora.js';
import { suportaSuperficie, abrirSuperficie, quadroSimulado } from './ra-superficie.js';

const FOLGA = 0.036;
const AVISOS = {
  procurando: 'Aponte o celular para a mesa e mova devagar.',
  previa: 'Achei a mesa. Toque em "Fixar aqui".',
  fixada: 'Cidade na mesa. Ande em volta e toque nos nomes.',
  perdida: 'Perdi a mesa de vista. Aponte o celular de volta.',
};

export function ligarMesaCelular({ renderer, camera, cena, mesa, base, $, simular, aoEntrar, aoSair, avisar }) {
  const botao = $('btMesa');
  const ancora = A.novaAncora('mesa');
  let sessao = null, ativo = false, abrindo = false, envoltorio = null, faseVista = '';
  if (simular) botao.hidden = false;
  else suportaSuperficie().then(sim => { botao.hidden = !sim; if (sim) $('btCamera').classList.remove('principal'); });

  function embrulhar() {
    mesa.position.set(0, 0, 0); mesa.rotation.set(0, 0, 0); mesa.scale.setScalar(1); mesa.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(base);
    const tam = caixa.getSize(new THREE.Vector3()), centro = caixa.getCenter(new THREE.Vector3());
    const s = 1 / Math.max(tam.x, tam.z);
    envoltorio = new THREE.Group(); envoltorio.visible = false; cena.add(envoltorio); envoltorio.add(mesa);
    mesa.scale.setScalar(s); mesa.position.set(-centro.x * s, -FOLGA - caixa.min.y * s, -centro.z * s);
  }
  function restaurar() {
    ativo = false; sessao = null;
    cena.add(mesa); mesa.position.set(0, 0, 0); mesa.scale.setScalar(1); envoltorio?.removeFromParent(); envoltorio = null;
    avisar('');
    aoSair();
  }
  function aplicar() {
    if (!envoltorio) return;
    const L = A.comprimento(ancora);
    envoltorio.scale.setScalar(L);
    envoltorio.position.fromArray(ancora.posicao); envoltorio.position.y += FOLGA * L;
    envoltorio.rotation.set(0, A.anguloTotal(ancora), 0);
    envoltorio.visible = ancora.fase === 'previa' || ancora.fase === 'fixada';
  }
  function fase(f) {
    faseVista = f;
    $('btFixar').hidden = f !== 'previa';
    $('btMover').hidden = f !== 'fixada';
    avisar(AVISOS[f], f === 'fixada' ? 5000 : 0);
    aplicar();
  }

  async function entrar() {
    if (ativo || abrindo || !window.maquetePronta) return;
    abrindo = true; botao.disabled = true;
    aoEntrar(); embrulhar(); ativo = true; A.restaurar(ancora);
    if (simular) {
      camera.position.set(0, 0.55, 0.62); camera.lookAt(0, 0, 0); camera.fov = innerWidth < innerHeight ? 70 : 45; camera.updateProjectionMatrix();
      A.reposicionar(ancora); fase('procurando');
    } else {
      try {
        sessao = await abrirSuperficie({
          renderer, camera, cena, maquete: { grupo: envoltorio }, ancora, raizOverlay: $('interface'),
          aoFase: fase, aoSair: restaurar,
        });
      } catch (e) {
        console.warn(e); restaurar();
        avisar(`Este celular não abriu a RA na mesa (código: ${e.name}). Use "RA com a câmera".`, 12000);
      }
    }
    abrindo = false; botao.disabled = false;
  }

  botao.addEventListener('click', entrar);
  $('btFixar').addEventListener('click', () => { if (sessao) sessao.fixar(); else if (ativo && A.fixar(ancora)) fase('fixada'); });
  $('btMover').addEventListener('click', () => { if (sessao) sessao.reposicionar(); else if (ativo) { A.reposicionar(ancora); fase('procurando'); } });

  return {
    quadro(frame) {
      if (!ativo) return;
      if (sessao) sessao.quadro(frame);
      else if (simular) { quadroSimulado({ camera, ancora, perdido: false }); if (ancora.fase !== faseVista) fase(ancora.fase); }
      aplicar();
    },
    girar(s) { A.girar(ancora, s); aplicar(); },
    tamanho(s) { A.aumentar(ancora, s); aplicar(); avisar('Largura aproximada: ' + A.textoTamanho(ancora), 2500); },
    sair() { if (sessao) sessao.sair(); else if (ativo) restaurar(); },
    get visivel() { return !!envoltorio?.visible; }, get ancora() { return ancora; },
  };
}
