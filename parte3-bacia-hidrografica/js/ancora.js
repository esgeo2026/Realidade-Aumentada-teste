// Posição, tamanho e giro da linha do tempo na sala. Não conhece o progresso das perguntas.
// Fases: 'procurando' (sem superfície), 'previa' (base transparente), 'fixada', 'perdida' (rastreamento caiu).
// 'mesa' é o mesmo tamanho de 'carteira' (nome usado pela RA de câmera parada).
export const TAMANHOS = { carteira: { nome: 'Carteira', base: 0.6 }, mesa: { nome: 'Mesa', base: 0.6 }, chao: { nome: 'Chão da sala', base: 1.8 } };
export const PASSO_GIRO = 15, PASSO_TAMANHO = 1.15, MINIMO = 0.5, MAXIMO = 2;

export function novaAncora(modo = 'carteira') {
  return { modo, fase: 'procurando', antesDaPerda: null, posicao: [0, 0, 0], rumo: 0, giro: 0, fator: 1 };
}
export const comprimento = a => TAMANHOS[a.modo].base * a.fator;
export const textoTamanho = a => {
  const m = comprimento(a);
  return m < 1 ? Math.round(m * 100) + ' cm' : m.toFixed(2).replace('.', ',') + ' m';
};
export const anguloTotal = a => a.rumo + a.giro * Math.PI / 180;

export function aumentar(a, sentido) {
  a.fator = Math.max(MINIMO, Math.min(MAXIMO, a.fator * (sentido > 0 ? PASSO_TAMANHO : 1 / PASSO_TAMANHO)));
  if (Math.abs(a.fator - 1) < 0.01) a.fator = 1;
}
export function girar(a, sentido) { a.giro = ((a.giro + sentido * PASSO_GIRO) % 360 + 360) % 360; }
export function restaurar(a) { a.fator = 1; a.giro = 0; }

// superficie: { posicao:[x,y,z], rumo } quando há uma superfície horizontal sob o centro da câmera, ou null
export function superficie(a, s) {
  if (a.fase !== 'procurando' && a.fase !== 'previa') return;
  if (s) { a.posicao = s.posicao.slice(); a.rumo = s.rumo; a.fase = 'previa'; } else a.fase = 'procurando';
}
export function fixar(a) { if (a.fase !== 'previa') return false; a.fase = 'fixada'; return true; }
export function reposicionar(a) { a.fase = 'procurando'; a.antesDaPerda = null; }
export function rastreio(a, ok) {
  if (!ok && a.fase !== 'perdida') { a.antesDaPerda = a.fase; a.fase = 'perdida'; }
  else if (ok && a.fase === 'perdida') { a.fase = a.antesDaPerda || 'procurando'; a.antesDaPerda = null; }
}
