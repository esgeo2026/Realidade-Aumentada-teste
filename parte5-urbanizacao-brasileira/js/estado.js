// Progresso e regras. Não conhece posição, giro nem tamanho da maquete.
export const CHAVE = 'ra-urbanizacao-v1';
const linhaVazia = () => ({ problema: '', evidencia: '', proposta: '' });

export function novoProgresso() {
  return {
    v: 1, cena: 0, tarefas: {}, respostas: {}, concluidas: [],
    problemas5: [],
    plano: { acoes: {}, tres: [], vistos: [], ligacoes: {}, primeira: '', pendencia: '', justPrioridade: '', justPendencia: '', oral: false, ok: false },
    sintese: { lugares: {}, ok: false },
    local: { lugar: '', itens: [linhaVazia(), linhaVazia(), linhaVazia()], tracos: [], papel: false, ok: false },
  };
}

// ---------- cenas: observar, manipular, responder, retorno, avançar ----------
export const chaveTarefa = (cena, t) => cena + ':' + t;
export const tarefaFeita = (p, cena, t) => !!p.tarefas[chaveTarefa(cena, t)];
export function marcarTarefa(p, cena, t) { p.tarefas[chaveTarefa(cena, t)] = true; }
export const podeResponder = (p, c) => c.tarefas.every(t => tarefaFeita(p, c.id, t.id));
export const registro = (p, qid) => p.respostas[qid] || { erros: 0, retomada: false, certa: false };
export const perguntaAtual = (p, c) => c.perguntas.find(q => !registro(p, q.id).certa) || null;

// indice: posição da opção no CONTEÚDO (0 = correta)
export function responder(p, cenas, cenaId, indice) {
  const i = cenas.findIndex(c => c.id === cenaId), c = cenas[i];
  if (i !== p.cena || p.concluidas.includes(cenaId) || !podeResponder(p, c)) return null;
  const q = perguntaAtual(p, c); if (!q) return null;
  const r = { ...registro(p, q.id) };
  const alvo = r.retomada ? q.retomada : q;
  if (!alvo.opcoes[indice]) return null;
  if (indice === 0) { r.certa = true; p.respostas[q.id] = r; return { certo: true, pergunta: q }; }
  const res = { certo: false, texto: alvo.opcoes[indice].erro, pergunta: q, entrouRetomada: false };
  if (!r.retomada) { r.erros++; if (r.erros >= 2) { r.retomada = true; res.entrouRetomada = true; } }
  p.respostas[q.id] = r;
  return res;
}
export const cenaRespondida = (p, c) => !c.desafio && c.perguntas.every(q => registro(p, q.id).certa);
export function avancar(p, cenas) {
  const c = cenas[p.cena];
  if (!c || !(c.desafio ? p.plano.ok : cenaRespondida(p, c))) return false;
  if (!p.concluidas.includes(c.id)) p.concluidas.push(c.id);
  p.cena++;
  return true;
}

// ---------- conselho da cidade ----------
export const custoPlano = (p, acoes) => Object.keys(p.plano.acoes).reduce((s, id) => s + acoes.find(a => a.id === id).custo, 0);
export function posicionarAcao(p, acoes, limite, id, local) {
  const a = acoes.find(x => x.id === id);
  if (!a || !a.locais.some(l => l.id === local)) return false;
  const custo = custoPlano(p, acoes) - (p.plano.acoes[id] ? a.custo : 0) + a.custo;
  if (custo > limite) return false;
  p.plano.acoes[id] = local; p.plano.ok = false;
  return true;
}
export function retirarAcao(p, id) {
  delete p.plano.acoes[id]; p.plano.ok = false;
  for (const k of Object.keys(p.plano.ligacoes)) if (p.plano.ligacoes[k] === id) delete p.plano.ligacoes[k];
  if (p.plano.primeira === id) p.plano.primeira = '';
}
// uma ação só resolve o problema dela quando é posta onde o problema está
export const acaoAtende = (p, acoes, id) => !!acoes.find(a => a.id === id)?.locais.find(l => l.id === p.plano.acoes[id])?.atende;
export const problemasSemAcao = (p, acoes, problemas) => problemas.filter(pr => !acoes.some(a => a.problema === pr.id && p.plano.acoes[a.id] && acaoAtende(p, acoes, a.id)));
const texto = t => (t || '').trim().length >= 15;

// Aceita planos diferentes. Devolve o que ainda falta.
export function avaliarPlano(p, acoes, limite) {
  const pl = p.plano, faltas = [], colocadas = Object.keys(pl.acoes);
  if (pl.tres.length !== 3) faltas.push('Escolham três problemas visíveis.');
  else if (pl.tres.some(id => !pl.vistos.includes(id))) faltas.push('Vejam na maquete a evidência dos três problemas escolhidos.');
  if (custoPlano(p, acoes) > limite) faltas.push('O plano passou de seis créditos.');
  if (!colocadas.length) faltas.push('Posicionem ao menos uma ação.');
  for (const id of colocadas) {
    const a = acoes.find(x => x.id === id);
    if (!acaoAtende(p, acoes, id)) faltas.push(`"${a.nome}" está em um lugar onde o problema escolhido não aparece. Mudem o local ou retirem a ação.`);
    else if (!pl.tres.includes(a.problema)) faltas.push(`"${a.nome}" responde a um problema que não está entre os três. Troquem a ação ou o problema.`);
  }
  let pendentes = 0;
  for (const prob of pl.tres) {
    const lig = pl.ligacoes[prob];
    if (!lig) faltas.push('Digam, para cada um dos três problemas, qual ação responde a ele ou se fica para depois.');
    else if (lig === 'depois') pendentes++;
    else if (!pl.acoes[lig] || acoes.find(a => a.id === lig)?.problema !== prob || !acaoAtende(p, acoes, lig)) faltas.push('Há uma ligação em que a ação não responde ao problema marcado.');
  }
  if (!pl.primeira || !pl.acoes[pl.primeira]) faltas.push('Indiquem qual ação fariam primeiro.');
  if (pl.tres.length === 3 && !pendentes) faltas.push('Marquem qual problema fica para uma próxima etapa.');
  if (!pl.pendencia || pl.ligacoes[pl.pendencia] !== 'depois') faltas.push('Escolham a pendência que vão explicar.');
  if (!pl.oral && !(texto(pl.justPrioridade) && texto(pl.justPendencia))) faltas.push('Justifiquem por escrito a prioridade e a pendência, ou marquem que explicaram oralmente.');
  return { ok: !faltas.length, faltas: [...new Set(faltas)] };
}

// ---------- esquema e transferência local ----------
export function avaliarSintese(p, esquema) {
  const usados = esquema.lugares.map(l => p.sintese.lugares[l.id]);
  const erradas = esquema.lugares.filter(l => p.sintese.lugares[l.id] && !l.aceita.includes(p.sintese.lugares[l.id])).map(l => l.id);
  const ok = usados.every(Boolean) && !erradas.length && new Set(usados).size === usados.length;
  return { ok, erradas, faltam: usados.filter(u => !u).length };
}
export function avaliarLocal(p) {
  const faltas = [];
  if (p.local.lugar.trim().length < 3) faltas.push('Digam qual rua ou bairro o grupo escolheu.');
  p.local.itens.forEach((it, i) => { if (['problema', 'evidencia', 'proposta'].some(k => it[k].trim().length < 3)) faltas.push(`Completem o problema ${i + 1}: problema, evidência e proposta.`); });
  if (!p.local.tracos.length && !p.local.papel) faltas.push('Façam um croqui na tela ou marquem que desenharam no papel.');
  return { ok: !faltas.length, faltas };
}

// ---------- guardar no navegador ----------
export function ler(armazem, cenas) {
  try {
    const d = JSON.parse(armazem.getItem(CHAVE));
    if (!d || d.v !== 1 || !Number.isInteger(d.cena) || d.cena < 0 || d.cena > cenas.length) return novoProgresso();
    const base = novoProgresso();
    const p = { ...base, ...d, plano: { ...base.plano, ...d.plano }, sintese: { ...base.sintese, ...d.sintese }, local: { ...base.local, ...d.local } };
    // toda cena anterior à atual precisa estar respondida
    for (let i = 0; i < p.cena; i++) {
      const c = cenas[i];
      if (c.desafio ? !p.plano.ok : !c.perguntas.every(q => p.respostas[q.id]?.certa)) return novoProgresso();
    }
    p.concluidas = cenas.slice(0, p.cena).map(c => c.id);
    if (!Array.isArray(p.local.itens) || p.local.itens.length !== 3) p.local.itens = base.local.itens;
    return p;
  } catch { return novoProgresso(); }
}
export function guardar(armazem, p) { try { armazem.setItem(CHAVE, JSON.stringify(p)); return true; } catch { return false; } }
