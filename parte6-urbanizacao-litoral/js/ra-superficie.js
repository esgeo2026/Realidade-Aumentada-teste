// Degrau 1 da RA: WebXR immersive-ar com hit-test (Android com ARCore).
// Extraído do app.js anterior. Não conhece missões nem interface: só a âncora (ancora.js) e a sessão.
// Quem chama (app.js) posiciona a maquete a partir da âncora e reage a aoFase.
import * as THREE from 'three';
import * as A from './ancora.js';

const m4 = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), eixoY = new THREE.Vector3();
const rumoPara = (a, o) => Math.atan2(o.x - a.x, o.z - a.z);

export async function suportaSuperficie() {
  try { return !!(navigator.xr && window.isSecureContext && await navigator.xr.isSessionSupported('immersive-ar')); } catch { return false; }
}

// Abre a sessão. Em falha, lança o erro (o chamador mostra "código: e.name") e deixa tudo como estava.
// aoFase(fase) é chamado quando a fase da âncora muda: 'procurando' | 'previa' | 'fixada' | 'perdida'.
// aoSair() é chamado uma vez, quando a sessão termina (por sair() ou pelo sistema).
// opcoes.passaSelect(elemento): true deixa o toque no elemento virar "select" do WebXR (padrão: só a própria raiz).
export async function abrirSuperficie({ renderer, camera, cena, maquete, ancora, raizOverlay, aoFase = () => {}, aoSair = () => {}, passaSelect }) {
  const antes = { fov: camera.fov, aspect: camera.aspect, tinhaXr: renderer.xr.enabled };
  renderer.xr.enabled = true;
  let sessao = null, fonteHit = null, ultimoHit = null, ancoraXR = null, pedidoFixar = false, geracao = 0, faseAvisada = null, encerrada = false;

  const avisarFase = () => { if (ancora.fase !== faseAvisada) { faseAvisada = ancora.fase; aoFase(faseAvisada); } };
  const soltarAncora = () => { geracao++; try { ancoraXR?.delete(); } catch { /* já removida */ } ancoraXR = null; pedidoFixar = false; };
  const deixarPassar = passaSelect || (el => el === raizOverlay);
  const bloquear = e => { if (!deixarPassar(e.target)) e.preventDefault(); };

  try {
    sessao = await navigator.xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test', 'dom-overlay'], optionalFeatures: ['anchors'], domOverlay: { root: raizOverlay },
    });
    renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(sessao);
    fonteHit = await sessao.requestHitTestSource({ space: await sessao.requestReferenceSpace('viewer') });
  } catch (e) {
    try { await sessao?.end(); } catch { /* sessão já encerrada */ }
    renderer.xr.enabled = antes.tinhaXr;
    throw e;
  }
  raizOverlay.addEventListener('beforexrselect', bloquear);
  sessao.addEventListener('end', () => {
    if (encerrada) return; encerrada = true;
    fonteHit = null; soltarAncora();
    raizOverlay.removeEventListener('beforexrselect', bloquear);
    camera.fov = antes.fov; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
    aoSair();
  });
  camera.clearViewOffset();
  A.reposicionar(ancora); faseAvisada = null; avisarFase();

  function concluirFixacao() { if (A.fixar(ancora)) avisarFase(); }

  // Chamar uma vez por quadro dentro do laço de desenho, enquanto a sessão estiver aberta.
  function quadro(frame) {
    if (!frame || encerrada) return;
    const ref = renderer.xr.getReferenceSpace(), pose = frame.getViewerPose(ref);
    let ok = !!pose && !pose.emulatedPosition && frame.session.visibilityState !== 'hidden', poseAncora = null;
    if (ancoraXR) { poseAncora = frame.getPose(ancoraXR.anchorSpace, ref); if (!poseAncora) ok = false; }
    A.rastreio(ancora, ok);
    if (ok && poseAncora && ancora.fase === 'fixada') { const t = poseAncora.transform.position; ancora.posicao = [t.x, t.y, t.z]; }
    if (ok && fonteHit && (ancora.fase === 'procurando' || ancora.fase === 'previa')) {
      const hit = frame.getHitTestResults(fonteHit)[0], h = hit?.getPose(ref);
      let s = null;
      if (h) {
        m4.fromArray(h.transform.matrix); eixoY.setFromMatrixColumn(m4, 1);
        if (eixoY.y > 0.9) { v1.setFromMatrixPosition(m4); const o = pose.transform.position; v2.set(o.x, o.y, o.z); s = { posicao: v1.toArray(), rumo: rumoPara(v1, v2) }; }
      }
      ultimoHit = s ? hit : null;
      A.superficie(ancora, s);
      if (pedidoFixar && ancora.fase === 'previa') {
        pedidoFixar = false; const minha = ++geracao;
        ultimoHit?.createAnchor?.().then(a => { if (minha === geracao) ancoraXR = a; else a.delete(); }).catch(() => { /* sem âncora: vale a posição na sala */ });
        concluirFixacao();
      }
    }
    avisarFase();
  }

  return {
    quadro,
    // Pede para fixar. Só vale na fase 'previa'; a fixação termina no próximo quadro (aoFase('fixada')).
    fixar() { if (ancora.fase !== 'previa') return false; pedidoFixar = true; return true; },
    reposicionar() { A.reposicionar(ancora); soltarAncora(); avisarFase(); },
    sair() { return sessao.end().catch(() => {}); },
    get sessao() { return sessao; },
  };
}

// Ensaio sem WebXR (?simular=1): o centro da câmera da tela aponta para o plano y = 0.
// perdido: boolean (ou função que devolve boolean) para simular perda de rastreamento.
const raio = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), centro = new THREE.Vector2(0, 0);
export function quadroSimulado({ camera, ancora, perdido }) {
  A.rastreio(ancora, !(typeof perdido === 'function' ? perdido() : perdido));
  if (ancora.fase === 'procurando' || ancora.fase === 'previa') {
    camera.updateMatrixWorld(); raio.setFromCamera(centro, camera);
    const ponto = raio.ray.intersectPlane(plano, v1);
    A.superficie(ancora, ponto && ponto.length() < 3 ? { posicao: ponto.toArray(), rumo: rumoPara(ponto, camera.position) } : null);
  }
}
