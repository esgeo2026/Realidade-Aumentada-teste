// Testa por cálculo as regras de desbloqueio, o conteúdo e o posicionamento. Uso: node ferramentas/testar-regras.mjs
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CARTOES, PERIODOS, FAIXAS, CONEXOES } from '../js/conteudo.js';
import * as E from '../js/estado.js';
import * as A from '../js/ancora.js';

let falhas = 0, total = 0;
const conferir = (nome, ok, detalhe = '') => { total++; if (!ok) falhas++; console.log((ok ? '  certo : ' : '  FALHA : ') + nome + (detalhe ? ' (' + detalhe + ')' : '')); };
const memoria = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = v; } });
const img = c => existsSync(fileURLToPath(new URL('../img/' + c, import.meta.url)));

// conteúdo
conferir('Há 16 acontecimentos em ordem de data, de 1822 a 1889', CARTOES.length === 16 && CARTOES[0].ano === 1822 && CARTOES.at(-1).ano === 1889 && CARTOES.every((c, i) => !i || c.ano >= CARTOES[i - 1].ano));
conferir('Os períodos aparecem em sequência', CARTOES.every((c, i) => !i || c.periodo >= CARTOES[i - 1].periodo) && PERIODOS.length === 3);
conferir('Todo cartão tem leitura, detalhe, pergunta, retorno e retomada', CARTOES.every(c => c.oque && c.porque && c.detalhe.texto && c.pergunta.retorno && c.retomada.explicacao && c.pergunta.opcoes.length === 3 && c.retomada.opcoes.length === 2));
conferir('Toda alternativa errada tem pista própria', CARTOES.every(c => [c.pergunta, c.retomada].every(q => !q.opcoes[0].pista && q.opcoes.slice(1).every(o => o.pista))));
const tipos = new Set(CARTOES.map(c => c.pergunta.tipo));
conferir('Há perguntas de causa, imagem, localização e comparação', tipos.size === 4, [...tipos].join(', '));
conferir('Todas as imagens existem', CARTOES.every(c => img(`cenas/${c.cena}.webp`) && (!c.cenaExtra || img(`cenas/${c.cenaExtra}.webp`)) && (!c.peca || img(`pecas/${c.peca}.webp`))) && PERIODOS.every(p => p.cena.every(n => n === 'mapa' || img(`pecas/${n}.webp`))));
conferir('Faixas e conexões apontam para cartões existentes', FAIXAS.every(f => CARTOES.some(c => c.id === f.cartao) && f.ate > f.de) && CONEXOES.every(k => [k.de, k.para].every(id => CARTOES.some(c => c.id === id))));
conferir('Balaiada vai até 1841 e Farroupilha até 1845', FAIXAS.some(f => f.nome.startsWith('Balaiada') && f.ate === 1841) && FAIXAS.some(f => f.nome.startsWith('Farroupilha') && f.ate === 1845));

// percurso completo: um erro em uns cartões, dois erros (retomada) em outros
const p = E.novoProgresso(), armazem = memoria();
let ordemOk = true, bloqueioOk = true, preservaOk = true, retomadas = 0;
for (let i = 0; i < CARTOES.length; i++) {
  const c = CARTOES[i];
  if (E.ultimoLiberado(p, CARTOES).id !== c.id) ordemOk = false;
  if (E.podeRevelar(p, CARTOES) || E.revelar(p, CARTOES)) bloqueioOk = false;
  if (i + 1 < CARTOES.length && E.responder(p, CARTOES, CARTOES[i + 1].id, 0) !== null) bloqueioOk = false;
  const antes = p.concluidos.join();
  const erros = i % 3; // 0, 1 ou 2 erros
  for (let k = 0; k < erros; k++) {
    const r = E.responder(p, CARTOES, c.id, k + 1);
    if (r.certo || !r.texto || p.concluidos.join() !== antes || E.podeRevelar(p, CARTOES)) preservaOk = false;
  }
  if (erros === 2) {
    if (E.fase(p, c.id) !== 'retomada') preservaOk = false;
    const r = E.responder(p, CARTOES, c.id, 1); if (r.certo || E.podeRevelar(p, CARTOES)) preservaOk = false;
    retomadas++;
  }
  // simula fechar e reabrir a página no meio do caminho
  E.guardar(armazem, p);
  if (JSON.stringify(E.ler(armazem, CARTOES)) !== JSON.stringify(p)) preservaOk = false;
  if (!E.responder(p, CARTOES, c.id, 0).certo) ordemOk = false;
  if (i + 1 < CARTOES.length && E.revelar(p, CARTOES)?.id !== CARTOES[i + 1].id) ordemOk = false;
}
conferir('Cada acerto libera exatamente o cartão seguinte, de 1822 a 1889', ordemOk);
conferir('Sem acerto, nada é revelado nem respondido adiante', bloqueioOk);
conferir('Erros dão pista, preservam o progresso e sobrevivem a recarregar', preservaOk);
conferir('Depois de dois erros, o acerto na retomada libera o avanço', retomadas === 5, retomadas + ' retomadas no percurso');
conferir('A linha só fica completa depois da pergunta de 1889', E.concluirLinha(p, CARTOES) === true && E.concluirLinha(E.novoProgresso(), CARTOES) === false);

const lixo = memoria(); lixo.setItem(E.CHAVE, '{"v":1,"liberados":9,"concluidos":["republica"]}');
conferir('Progresso incoerente ou corrompido volta ao começo', E.ler(lixo, CARTOES).liberados === 1);

// posicionamento
const a = A.novaAncora('carteira');
conferir('Carteira começa com 60 cm e chão com 1,80 m', A.textoTamanho(a) === '60 cm' && A.textoTamanho(A.novaAncora('chao')) === '1,80 m');
conferir('Não dá para fixar sem superfície', A.fixar(a) === false);
A.superficie(a, { posicao: [1, 0, -1], rumo: 0.5 });
conferir('Com superfície aparece a prévia, ainda ajustável', a.fase === 'previa');
A.superficie(a, { posicao: [1.2, 0, -1], rumo: 0.4 });
A.fixar(a); A.superficie(a, { posicao: [9, 9, 9], rumo: 3 });
conferir('Depois de fixada, a posição não segue mais a câmera', a.fase === 'fixada' && a.posicao[0] === 1.2 && a.rumo === 0.4);
for (let i = 0; i < 3; i++) A.girar(a, 1);
A.aumentar(a, 1); A.aumentar(a, 1);
conferir('Giro de 15 em 15 graus e tamanho proporcional', a.giro === 45 && A.textoTamanho(a) === '79 cm', A.textoTamanho(a));
A.rastreio(a, false); const perdida = a.fase; A.rastreio(a, true);
conferir('Perder e recuperar o rastreamento mantém posição, giro e tamanho', perdida === 'perdida' && a.fase === 'fixada' && a.giro === 45 && a.posicao[0] === 1.2);
A.restaurar(a);
conferir('Restaurar volta ao tamanho e ao giro iniciais', a.giro === 0 && a.fator === 1);
for (let i = 0; i < 30; i++) A.aumentar(a, 1); const max = a.fator; for (let i = 0; i < 40; i++) A.aumentar(a, -1);
conferir('O tamanho tem limites', max === 2 && a.fator === 0.5);
A.reposicionar(a);
conferir('Reposicionar volta a procurar a superfície', a.fase === 'procurando');

console.log(`${total - falhas} de ${total} certos`);
process.exitCode = falhas ? 1 : 0;
