// Testa por cálculo o conteúdo, os desbloqueios, o conselho, o esquema e o progresso. Uso: node ferramentas/testar-regras.mjs
import { CENAS, PROBLEMAS, ACOES, CREDITOS_PLANO, ESQUEMA, REGIOES, ANOS_CURVAS, POPULACAO } from '../js/conteudo.js';
import * as E from '../js/estado.js';
import * as A from '../js/ancora.js';

let falhas = 0, total = 0;
const conferir = (nome, ok, det = '') => { total++; if (!ok) falhas++; console.log((ok ? '  certo : ' : '  FALHA : ') + nome + (det ? ' (' + det + ')' : '')); };
const memoria = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });
const perguntas = CENAS.flatMap(c => c.perguntas);

conferir('Oito cenas; a última é o conselho da cidade', CENAS.length === 8 && CENAS[7].desafio === true);
conferir('Nove perguntas de avanço, com duas nas cenas 4 e 6', perguntas.length === 9 && CENAS[3].perguntas.length === 2 && CENAS[5].perguntas.length === 2);
conferir('Cada pergunta tem 3 opções, retorno, pista e retomada de 2 opções', perguntas.every(q => q.opcoes.length === 3 && q.retorno && q.pista && q.retomada.comparacao.length === 2 && q.retomada.opcoes.length === 2));
conferir('Cada alternativa errada tem explicação própria', perguntas.every(q => [q, q.retomada].every(x => !x.opcoes[0].erro && x.opcoes.slice(1).every(o => o.erro))));
conferir('Gabarito de q1 é 1970', perguntas[0].opcoes[0].t === '1970');
conferir('Dados da cena 1: 19 e 33 milhões; 160 e 30; 45% e 56%', POPULACAO[1950].urbana === 19 && POPULACAO[1950].rural === 33 && POPULACAO[2010].urbana === 160 && POPULACAO[2010].rural === 30 && POPULACAO[1960].pu === 45 && POPULACAO[1970].pu === 56);
const cruza = id => ANOS_CURVAS[REGIOES[id].valores.findIndex(v => v >= 50)];
conferir('Nas curvas, o Sudeste passa de 50% antes das outras e todas têm 50% ou mais em 1980', ['su', 'co', 'no', 'ne'].every(r => cruza(r) > cruza('se')) && Object.values(REGIOES).every(r => r.valores[3] >= 50), Object.keys(REGIOES).map(r => r + ' ' + cruza(r)).join(', '));
conferir('Ações custam 3, 2, 2 e 3, com 6 créditos', ACOES.map(a => a.custo).join() === '3,2,2,3' && CREDITOS_PLANO === 6);

// percurso das cenas, com erros e retomadas
const p = E.novoProgresso(), arm = memoria();
let bloqueio = true, ordem = true, preserva = true, retomadas = 0, n = 0;
for (let i = 0; i < 7; i++) {
  const c = CENAS[i];
  if (p.cena !== i) ordem = false;
  if (E.responder(p, CENAS, c.id, 0) !== null || E.avancar(p, CENAS)) bloqueio = false; // sem manipular
  if (E.responder(p, CENAS, CENAS[i + 1].id, 0) !== null) bloqueio = false;
  c.tarefas.forEach((t, k) => { E.marcarTarefa(p, c.id, t.id); if (k < c.tarefas.length - 1 && E.podeResponder(p, c)) bloqueio = false; });
  for (const q of c.perguntas) {
    const erros = n++ % 3;
    for (let k = 0; k < erros; k++) { const r = E.responder(p, CENAS, c.id, k + 1); if (r.certo || !r.texto || E.avancar(p, CENAS)) preserva = false; }
    if (erros === 2) { if (!E.registro(p, q.id).retomada) preserva = false; const r = E.responder(p, CENAS, c.id, 1); if (r.certo) preserva = false; retomadas++; }
    E.guardar(arm, p); if (JSON.stringify(E.ler(arm, CENAS)) !== JSON.stringify(p)) preserva = false;
    if (!E.responder(p, CENAS, c.id, 0)?.certo) ordem = false;
    if (q !== c.perguntas.at(-1) && E.avancar(p, CENAS)) bloqueio = false;
  }
  if (!E.avancar(p, CENAS)) ordem = false;
}
conferir('Cada cena só abre a seguinte depois de manipular e acertar', ordem && p.cena === 7);
conferir('Sem as interações ou com pergunta pendente, não avança', bloqueio);
conferir('Erros explicam, preservam o progresso e sobrevivem a recarregar', preserva);
conferir('Depois de dois erros vem a retomada, e o acerto nela libera', retomadas === 3, retomadas + ' retomadas');

// conselho
conferir('O conselho não conclui sem plano', !E.avancar(p, CENAS) && !E.avaliarPlano(p, ACOES, CREDITOS_PLANO).ok);
const pl = p.plano;
conferir('Cabe rede (3) + moradia (3) = 6, e nada mais', E.posicionarAcao(p, ACOES, 6, 'rede', 'alto') && E.posicionarAcao(p, ACOES, 6, 'casas', 'alto') && !E.posicionarAcao(p, ACOES, 6, 'onibus', 'alto') && E.custoPlano(p, ACOES) === 6);
conferir('Dá para mudar o local de uma ação sem pagar de novo', E.posicionarAcao(p, ACOES, 6, 'rede', 'jardim') && E.custoPlano(p, ACOES) === 6);
E.posicionarAcao(p, ACOES, 6, 'rede', 'alto');
const montar = (tres, ligacoes, primeira, pend, oral = false, txt = true) => { Object.assign(pl, { tres, vistos: [...tres], ligacoes, primeira, pendencia: pend, oral, justPrioridade: txt ? 'Porque o esgoto chega ao rio perto das casas.' : '', justPendencia: txt ? 'Faltaram créditos; fica para a próxima etapa.' : '' }); return E.avaliarPlano(p, ACOES, CREDITOS_PLANO); };
const planoA = montar(['esgoto', 'moradia', 'distancia'], { esgoto: 'rede', moradia: 'casas', distancia: 'depois' }, 'rede', 'distancia');
conferir('Plano A (rede + moradia; distância fica para depois) é aceito', planoA.ok, planoA.faltas.join(' | '));
E.retirarAcao(p, 'rede'); E.retirarAcao(p, 'casas'); E.posicionarAcao(p, ACOES, 6, 'onibus', 'alto'); E.posicionarAcao(p, ACOES, 6, 'seletiva', 'alto'); E.posicionarAcao(p, ACOES, 6, 'rede', 'alto') ;
conferir('Não dá para passar de 6 créditos (2 + 2 + 3)', !pl.acoes.rede && E.custoPlano(p, ACOES) === 4);
const planoB = montar(['onibus', 'lixo', 'esgoto'], { onibus: 'onibus', lixo: 'seletiva', esgoto: 'depois' }, 'onibus', 'esgoto', true, false);
conferir('Plano B diferente, justificado oralmente, também é aceito', planoB.ok, planoB.faltas.join(' | '));
conferir('Sem justificativa escrita nem oral, não libera', !montar(['onibus', 'lixo', 'esgoto'], pl.ligacoes, 'onibus', 'esgoto', false, false).ok);
conferir('Sem ver a evidência, não libera', (montar(['onibus', 'lixo', 'esgoto'], pl.ligacoes, 'onibus', 'esgoto'), pl.vistos = ['onibus'], !E.avaliarPlano(p, ACOES, 6).ok));
conferir('Ligação de ação com problema errado é recusada', !montar(['onibus', 'lixo', 'esgoto'], { onibus: 'seletiva', lixo: 'onibus', esgoto: 'depois' }, 'onibus', 'esgoto').ok);
conferir('Ação em lugar já atendido é recusada', (E.posicionarAcao(p, ACOES, 6, 'onibus', 'jardim'), !montar(['onibus', 'lixo', 'esgoto'], { onibus: 'onibus', lixo: 'seletiva', esgoto: 'depois' }, 'onibus', 'esgoto').ok));
E.posicionarAcao(p, ACOES, 6, 'onibus', 'alto');
pl.ok = montar(['onibus', 'lixo', 'esgoto'], { onibus: 'onibus', lixo: 'seletiva', esgoto: 'depois' }, 'onibus', 'esgoto').ok;
conferir('Com o plano aceito, conclui a cena 8', E.avancar(p, CENAS) && p.cena === 8);

// esquema e nosso lugar
const s = p.sintese.lugares;
Object.assign(s, { a: 'mec', b: 'ind', c: 'exodo', d: 'aumento', e: 'demanda', f: 'desconc', g: 'conurbacao' });
conferir('Esquema com ramos trocados é apontado', !E.avaliarSintese(p, ESQUEMA).ok && E.avaliarSintese(p, ESQUEMA).erradas.join() === 'f,g');
Object.assign(s, { f: 'conurbacao', g: 'desconc' });
conferir('Esquema aceita as duas causas em qualquer ordem', E.avaliarSintese(p, ESQUEMA).ok);
conferir('Diagnóstico local vazio não passa', !E.avaliarLocal(p).ok);
p.local.lugar = 'Rua perto da escola'; p.local.itens = [0, 1, 2].map(() => ({ problema: 'Falta de calçada', evidencia: 'Pessoas andam na rua', proposta: 'Fazer calçada' })); p.local.papel = true;
conferir('Três problemas, evidências, propostas e croqui no papel são aceitos', E.avaliarLocal(p).ok);
E.guardar(arm, p);
conferir('Plano, esquema e nosso lugar ficam guardados', JSON.stringify(E.ler(arm, CENAS)) === JSON.stringify(p));
const lixo = memoria(); lixo.setItem(E.CHAVE, '{"v":1,"cena":5,"respostas":{}}');
conferir('Progresso incoerente volta ao começo', E.ler(lixo, CENAS).cena === 0);

const a = A.novaAncora('carteira');
A.superficie(a, { posicao: [0, 0, -1], rumo: 0.2 }); A.fixar(a); A.girar(a, 1); A.aumentar(a, 1); A.rastreio(a, false); A.rastreio(a, true);
conferir('Perda de rastreamento mantém lugar, giro e tamanho', a.fase === 'fixada' && a.giro === 15 && a.fator > 1.1);
A.reposicionar(a); conferir('Reposicionar volta a procurar a superfície', a.fase === 'procurando');
conferir('Carteira 60 cm e chão 1,80 m', A.textoTamanho(A.novaAncora('carteira')) === '60 cm' && A.textoTamanho(A.novaAncora('chao')) === '1,80 m');
console.log(`${total - falhas} de ${total} certos`);
process.exitCode = falhas ? 1 : 0;
