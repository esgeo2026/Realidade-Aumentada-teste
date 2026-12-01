// Progresso da atividade: o mesmo para a RA e para a vista 3D na tela.
// Os ajustes de posição, tamanho e giro NÃO passam por aqui, então nunca mudam os desbloqueios.
export const CHAVE = 'ra-brasil-imperial-v1';

export function novoProgresso() {
  return { v: 1, liberados: 1, concluidos: [], tentativas: {}, retomadas: {}, aberturas: [], completa: false };
}

export const periodoAtivo = (p, cartoes) => cartoes[p.liberados - 1].periodo;
export const ultimoLiberado = (p, cartoes) => cartoes[p.liberados - 1];
export const situacao = (p, cartoes, id) => {
  const i = cartoes.findIndex(c => c.id === id);
  if (i >= p.liberados) return 'fechado';
  return p.concluidos.includes(id) ? 'concluido' : 'aberto';
};
// em qual pergunta o aluno está: 'principal', 'retomada' ou 'respondida'
export const fase = (p, id) => p.concluidos.includes(id) ? 'respondida' : p.retomadas[id] ? 'retomada' : 'principal';

// Responde a pergunta do momento. "indice" é a posição da opção no CONTEÚDO (0 = correta).
export function responder(p, cartoes, id, indice) {
  if (situacao(p, cartoes, id) !== 'aberto') return null;
  const c = cartoes.find(x => x.id === id), qual = fase(p, id);
  const q = qual === 'retomada' ? c.retomada : c.pergunta;
  if (!q.opcoes[indice]) return null;
  if (indice === 0) {
    p.concluidos.push(id);
    return { certo: true, texto: c.pergunta.retorno };
  }
  const resultado = { certo: false, texto: q.opcoes[indice].pista, entrouRetomada: false };
  if (qual === 'principal') {
    p.tentativas[id] = (p.tentativas[id] || 0) + 1;
    if (p.tentativas[id] >= 2) { p.retomadas[id] = true; resultado.entrouRetomada = true; }
  }
  return resultado;
}

export const podeRevelar = (p, cartoes) => p.liberados < cartoes.length && p.concluidos.includes(cartoes[p.liberados - 1].id);

export function revelar(p, cartoes) {
  if (!podeRevelar(p, cartoes)) return null;
  p.liberados++;
  return cartoes[p.liberados - 1];
}

export function concluirLinha(p, cartoes) {
  if (p.concluidos.includes(cartoes[cartoes.length - 1].id)) p.completa = true;
  return p.completa;
}

export function marcarAbertura(p, periodo) { if (!p.aberturas.includes(periodo)) p.aberturas.push(periodo); }

// Lê o que está guardado e descarta qualquer coisa incoerente.
export function ler(armazem, cartoes) {
  try {
    const d = JSON.parse(armazem.getItem(CHAVE));
    if (!d || d.v !== 1 || !Number.isInteger(d.liberados) || d.liberados < 1 || d.liberados > cartoes.length) return novoProgresso();
    const p = Object.assign(novoProgresso(), d);
    const ids = cartoes.map(c => c.id);
    const feitos = new Set(Array.isArray(d.concluidos) ? d.concluidos : []);
    // todos os cartões anteriores ao último liberado precisam estar concluídos, e nenhum depois dele
    if (ids.slice(0, p.liberados - 1).some(id => !feitos.has(id)) || ids.slice(p.liberados).some(id => feitos.has(id))) return novoProgresso();
    p.concluidos = ids.filter(id => feitos.has(id));
    p.completa = p.completa === true && feitos.has(ids[ids.length - 1]);
    p.aberturas = Array.isArray(p.aberturas) ? p.aberturas : [];
    return p;
  } catch { return novoProgresso(); }
}
export function guardar(armazem, p) {
  try { armazem.setItem(CHAVE, JSON.stringify(p)); return true; } catch { return false; }
}
