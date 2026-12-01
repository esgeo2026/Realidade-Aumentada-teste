// Gera roteiro-para-conferir.md a partir do conteúdo da atividade. Uso: node ferramentas/gerar-roteiro.mjs
import { writeFileSync } from 'node:fs';
import { CARTOES, PERIODOS } from '../js/conteudo.js';

const cabecalho = `# Roteiro histórico para conferir

**O roteiro histórico e as referências do capítulo não vieram no pedido.** Todo o texto abaixo foi redigido para esta atividade. Compare com o capítulo antes de usar com a turma. Para corrigir, edite \`js/conteudo.js\` e rode \`node ferramentas/gerar-roteiro.mjs\`.

## O que foi conferido em fontes oficiais (01/12/2026)
Conferência pelos resumos de uma busca na internet, sem leitura integral das páginas.

| Informação | Fonte |
|---|---|
| Lei Áurea assinada pela princesa Isabel, como regente, com D. Pedro II na Europa | [Senado Notícias](https://www12.senado.leg.br/noticias/especiais/arquivo-s/senado-e-camara-aprovaram-lei-aurea-em-5-dias/senado-e-camara-aprovaram-lei-aurea-em-5-dias) |
| Constituição outorgada em 1824, com Poder Moderador | [Planalto](https://www.planalto.gov.br/ccivil_03/constituicao/constituicao24.htm), [Arquivo Nacional](https://mapa.an.gov.br/index.php/assuntos/15-dicionario/65-dicionario-da-administracao-publica-brasileira-do-periodo-imperial/298-poder-moderador) |
| Ato Adicional de 1834: assembleias provinciais e regência una | [Arquivo Nacional](https://mapa.an.gov.br/index.php/assuntos/15-dicionario/65-dicionario-da-administracao-publica-brasileira-do-periodo-imperial/258-ato-adicional) |
| Antecipação da maioridade em 1840 | [Arquivo Nacional](https://mapa.an.gov.br/index.php/assuntos/15-dicionario/65-dicionario-da-administracao-publica-brasileira-do-periodo-imperial/298-poder-moderador) |
| Lei Eusébio de Queirós, nº 581, de 4 de setembro de 1850 | [Câmara dos Deputados](https://www2.camara.leg.br/legin/fed/leimp/1824-1899/lei-581-4-setembro-1850-559820-norma-pl.html) |
| Estrada de Ferro Mauá inaugurada em 30 de abril de 1854 | [Biblioteca Nacional](https://bndigital.bn.gov.br/artigos/memoria-construcao-da-primeira-ferrovia-brasileira-a-estrada-de-ferro-maua/) |
| Manifesto Republicano publicado em A República, em dezembro de 1870 (um registro do mesmo acervo traz novembro) | [Arquivo Nacional](https://mapa.an.gov.br/index.php/ultimas-noticias/1159-aristides-lobo) |
| Datas da Cabanagem, Malês, Farroupilha, Sabinada e Balaiada (fontes didáticas e institucionais variadas) | [MultiRio](https://www.multirio.rio.rj.gov.br/index.php/reportagens/12770-revoltas-do-per%C3%ADodo-regencial-recursos-audiovisuais-e-outros-materiais), [Fundação Palmares](https://palmares.gov.br/?lang=en&p=40530) |

## Ainda não conferido: confira no capítulo
- **Cargo de presidente do Conselho de Ministros em 1847** e o termo "parlamentarismo às avessas": a busca não retornou fonte.
- Independência, guerra na Bahia, fechamento da Constituinte, Confederação do Equador e Frei Caneca.
- Cisplatina, idade do herdeiro na abdicação e as causas citadas.
- Participantes e motivos de cada revolta.
- Lei de Terras, café, trabalho escravizado e imigração.
- Guerra do Paraguai, alforria de combatentes e efeito sobre o Exército.
- Campanha abolicionista, Luiz Gama, José do Patrocínio, leis de 1871 e 1885.
- Texto sobre os efeitos da Lei Áurea e toda a explicação de 1889.

## Sobre as imagens
- As quatro pranchas são colagens ilustrativas. **Não são retratos nem documentos de época**, e a tela diz isso. Se foram geradas por IA, vale informar a turma.
- **Correção feita:** na cena da Lei Áurea, a prancha mostrava D. Pedro II atrás da princesa Isabel. Ele estava na Europa. O recorte usado retira a figura dele.
- Os quatro selos do documento de 1824 foram apresentados como representação dos quatro poderes. É uma leitura didática da ilustração.
- As figuras que lembram Frei Caneca e Deodoro foram descritas como ilustrações que "remetem" a eles. Os selos, as bandeiras, os uniformes e os cenários não foram conferidos quanto ao rigor histórico.
- O mapa usa o contorno atual do Brasil, muito simplificado, desenhado por código. Não é um mapa oficial nem mostra as divisas da época.
`;

let texto = cabecalho + '\n---\n';
CARTOES.forEach((c, i) => {
  if (!i || CARTOES[i - 1].periodo !== c.periodo) texto += `\n## ${PERIODOS[c.periodo].nome} (${PERIODOS[c.periodo].anos})\n\n${PERIODOS[c.periodo].abertura}\n`;
  texto += `\n### ${i + 1}. ${c.data} · ${c.titulo}${c.transicao ? ' (pergunta de transição)' : ''}\n\n- **O que aconteceu:** ${c.oque}\n- **Por que importa:** ${c.porque}\n- **Detalhe tocável (${c.detalhe.nome}):** ${c.detalhe.texto}\n- **Pergunta (${c.pergunta.tipo}):** ${c.pergunta.texto}\n`;
  c.pergunta.opcoes.forEach((o, k) => { texto += k ? `  - Errada: ${o.t}. Pista: ${o.pista}\n` : `  - **Certa:** ${o.t}\n`; });
  texto += `- **Retorno:** ${c.pergunta.retorno}\n- **Retomada:** ${c.retomada.explicacao} ${c.retomada.pergunta} Certa: ${c.retomada.opcoes[0].t}. Errada: ${c.retomada.opcoes[1].t}.\n`;
});
writeFileSync(new URL('../roteiro-para-conferir.md', import.meta.url), texto);
console.log('roteiro-para-conferir.md gerado com', CARTOES.length, 'cartões');
