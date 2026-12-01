// ============================ CONTEÚDO ============================
// O professor muda os textos aqui. Em toda pergunta, a PRIMEIRA opção é a correta (a tela embaralha).
// Fontes: capítulo 22 (Geografia 7, Livro 1, Callis/Poliedro, p. 133 a 144) e as indicadas em FONTES.

export const TITULO = 'Urbanização brasileira — uma cidade em transformação';
export const PERGUNTA_CENTRAL = 'Como o Brasil se tornou majoritariamente urbano e por que os serviços públicos chegaram de forma tão desigual aos bairros?';
export const AVISO_MAQUETE = 'Cenário didático fictício';

export const ESCALAS = { brasil: 'Escala: Brasil', rede: 'Escala: rede de cidades', bairro: 'Escala: bairro' };

// ---------- dados históricos ----------
export const FONTE_BARRAS = 'IBGE, Censos Demográficos, reproduzidos no capítulo 22, p. 134 e 143.';
export const POPULACAO = { // milhões de habitantes (texto do capítulo, arredondados) e % urbana (capítulo, p. 143)
  1950: { urbana: 19, rural: 33, pu: 36 },
  1960: { pu: 45 },
  1970: { pu: 56 },
  2010: { urbana: 160, rural: 30, pu: 84 },
};
export const FONTE_CURVAS = 'IBGE, Censos 1950 a 2010, gráfico do capítulo 22, p. 135. Valores aproximados, lidos no gráfico.';
export const ANOS_CURVAS = [1950, 1960, 1970, 1980, 1991, 2000, 2010];
export const REGIOES = {
  se: { nome: 'Sudeste', cor: '#00b7ff', traco: [], valores: [47, 58, 72, 82, 88, 91, 92], texto: 'Urbanização mais precoce: a população urbana passou a rural ainda nos anos 1950. A indústria se concentrava nas cidades da região.' },
  co: { nome: 'Centro-Oeste', cor: '#ff3b5c', traco: [10, 6], valores: [21, 33, 48, 68, 81, 86, 88], texto: 'Brasília, a nova capital, e as rodovias ajudaram a integrar o território e impulsionaram a urbanização. No campo, cresceram grandes propriedades.' },
  su: { nome: 'Sul', cor: '#3ddc5a', traco: [3, 5], valores: [29, 38, 44, 62, 74, 81, 84], texto: 'Propriedades familiares favoreceram a permanência de famílias no campo. A partir da década de 1970, o avanço da mecanização impulsionou o êxodo rural.' },
  no: { nome: 'Norte', cor: '#a45bff', traco: [14, 4, 3, 4], valores: [31, 38, 45, 51, 59, 69, 74], texto: 'No recorte do capítulo (segunda metade do século XX), ritmo relativamente mais lento, com indústria pontual e modesta nos centros urbanos.' },
  ne: { nome: 'Nordeste', cor: '#ffb000', traco: [8, 3], valores: [25, 32, 41, 50, 60, 69, 72], texto: 'No recorte do capítulo (segunda metade do século XX), ritmo relativamente mais lento, com indústria pontual e modesta nos centros urbanos.' },
};

export const CARTOES_RM = [
  { titulo: 'Conurbação', texto: 'Continuidade física das áreas urbanizadas de municípios vizinhos.' },
  { titulo: 'Metrópole', texto: 'Cidade que é um grande centro de influência sobre outras cidades.' },
  { titulo: 'Região metropolitana', texto: 'Agrupamento de municípios limítrofes instituído por lei complementar do estado para planejar e executar funções de interesse comum (Constituição Federal, art. 25, § 3º).' },
  { titulo: '1973', texto: 'A Lei Complementar nº 14 instituiu oito regiões metropolitanas: São Paulo, Belo Horizonte, Porto Alegre, Recife, Salvador, Curitiba, Belém e Fortaleza.' },
  { titulo: '1974', texto: 'A Lei Complementar nº 20 instituiu a Região Metropolitana do Rio de Janeiro.' },
  { titulo: 'REGIC 2018 (IBGE)', texto: 'Grande Metrópole Nacional: São Paulo. Metrópoles Nacionais: Brasília e Rio de Janeiro. É uma classificação da pesquisa de 2018.' },
];

export const ETAPAS = [ // etapas do cenário fictício (não são anos)
  { nome: 'Campo e pequeno núcleo', cor: '#ff2e88' },
  { nome: 'O núcleo cresce', cor: '#ff7a1a' },
  { nome: 'Chegam as fábricas', cor: '#ffd400' },
  { nome: 'Novos bairros', cor: '#8ee000' },
  { nome: 'As duas cidades se encontram', cor: '#00d0d9' },
  { nome: 'Bairros distantes', cor: '#9b4dff' },
];

// ---------- as oito cenas ----------
export const CENAS = [
  { id: 'c1', titulo: 'Quando o Brasil se tornou majoritariamente urbano?', curto: 'Mais gente na cidade', escala: 'brasil', nivel: 1,
    observar: 'Compare as duas barras, que usam a mesma escala. A rosa é a população urbana; a verde é a rural.',
    narracao: 'Urbanização é o aumento da participação da população urbana no total da população. Não basta a cidade ganhar gente: a parte que vive na cidade precisa crescer em relação ao conjunto.',
    tarefas: [{ id: 'milhoes', texto: 'Ver 1950 e 2010 em milhões' }, { id: 'p1960', texto: 'Ver 1960 em porcentagem' }, { id: 'p1970', texto: 'Ver 1970 em porcentagem' }],
    legenda: [{ forma: 'area', cor: '#ff2e88', texto: 'Barra urbana' }, { forma: 'area', cor: '#8ee000', texto: 'Barra rural' }, { forma: 'linha', cor: '#fff', texto: 'Linha de 50%' }],
    perguntas: [{ id: 'q1', texto: 'Em qual dos dois censos a população urbana já era maioria?',
      opcoes: [
        { t: '1970' },
        { t: '1960', erro: 'Em 1960 a barra urbana marca 45%. Ela ainda fica abaixo da metade.' },
        { t: 'Nos dois censos', erro: 'A cena mostra 45% em 1960, menos que a metade, e 56% em 1970. Só um dos censos passa de 50%.' },
      ],
      retorno: '1970. A barra urbana ultrapassa a metade da população.',
      pista: 'Veja a linha de 50% e compare as duas barras em cada censo.',
      retomada: { comparacao: ['1960: urbana 45%, rural 55%.', '1970: urbana 56%, rural 44%.'], pergunta: 'Qual barra urbana ficou acima da linha de 50%?',
        opcoes: [{ t: 'A de 1970' }, { t: 'A de 1960', erro: '45 é menor que 50.' }] } }] },

  { id: 'c2', titulo: 'Por que tantas pessoas migraram do campo para a cidade?', curto: 'Do campo para a cidade', escala: 'rede', nivel: 2,
    observar: 'Toque nos três elementos da maquete (ou nos botões). Veja o que muda no lugar de partida e no de destino.',
    narracao: 'Famílias diferentes podem migrar por motivos diferentes. Além das fábricas, a construção civil e os serviços urbanos precisavam de trabalhadores. A busca por escola, saúde e saneamento também pesou.',
    tarefas: [{ id: 'colheitadeira', texto: 'Ligar a colheitadeira' }, { id: 'terras', texto: 'Abrir o mapa das propriedades' }, { id: 'fabrica', texto: 'Abrir a fábrica' }, { id: 'familia', texto: 'Seguir a família' }],
    legenda: [{ forma: 'seta', cor: '#ff2e88', texto: 'Trajeto da família: campo para cidade' }, { forma: 'area', cor: '#ff7a1a', texto: 'Uma grande propriedade' }, { forma: 'area', cor: '#ffd400', texto: 'Muitas famílias em pouca terra' }],
    textos: {
      colheitadeira: 'A colheitadeira faz o trabalho de muitas pessoas. Em parte da lavoura, a demanda por mão de obra diminui.',
      terras: 'No mapa deste cenário, uma propriedade ocupa quase toda a área e muitas famílias dividem faixas pequenas. A terra está concentrada, e o acesso a ela é difícil.',
      fabrica: 'A fábrica abre vagas. Na cidade, a construção civil e os serviços (comércio, transporte, limpeza) também oferecem oportunidades.',
      familia: 'A família Silva, fictícia, sai do campo e vai para a cidade. Esse deslocamento, quando envolve grande parte da população rural, é chamado de êxodo rural. Outra família poderia se mudar para estudar ou buscar atendimento de saúde.',
    },
    perguntas: [{ id: 'q2', texto: 'Qual combinação ajuda a explicar o caminho da família?',
      opcoes: [
        { t: 'Menos oportunidades de trabalho no campo e vagas na cidade' },
        { t: 'Mais empregos na lavoura e fechamento da fábrica', erro: 'A cena mostra o contrário: a máquina reduziu o trabalho na lavoura, e a fábrica abriu vagas.' },
        { t: 'Crescimento das cidades sem deslocamento de pessoas', erro: 'A seta mostra a família se deslocando do campo para a cidade.' },
      ],
      retorno: 'Menos oportunidades de trabalho no campo e vagas na cidade. A cena combina um fator de saída com um fator de atração.',
      pista: 'Compare o que mudou no local de partida (lavoura e terra) e no destino (fábrica e serviços).',
      retomada: { comparacao: ['Partida: a máquina reduz o trabalho e a terra é concentrada.', 'Destino: fábrica, construção e serviços abrem vagas.'], pergunta: 'Qual é a direção do êxodo rural?',
        opcoes: [{ t: 'Do campo para a cidade' }, { t: 'Da cidade para o campo', erro: 'Volte à seta da família: ela começa na lavoura.' }] } }] },

  { id: 'c3', titulo: 'O processo teve o mesmo ritmo em todo o Brasil?', curto: 'Ritmos diferentes', escala: 'brasil', nivel: 3,
    observar: 'Escolha regiões no mapa. Compare duas curvas de cada vez e procure o momento em que cada uma cruza 50%.',
    narracao: 'Todas as regiões se urbanizaram, mas em ritmos diferentes, ligados à organização da economia e do território. No capítulo, em 1980 todas já tinham 50% ou mais de população urbana.',
    tarefas: [{ id: 'se', texto: 'Explorar o Sudeste' }, { id: 'su', texto: 'Explorar o Sul' }, { id: 'co', texto: 'Explorar o Centro-Oeste' }, { id: 'nn', texto: 'Explorar o Norte e o Nordeste' }, { id: 'cruzar', texto: 'Comparar Sudeste e Centro-Oeste' }],
    legenda: [{ forma: 'linha', cor: '#fff', texto: 'Linha de 50%' }, { forma: 'linha', cor: '#ffd400', texto: 'Rodovias (traçado esquemático)' }, { forma: 'ponto', cor: '#ff3b5c', texto: 'Brasília' }],
    perguntas: [{ id: 'q3', texto: 'Qual comparação é sustentada pelo gráfico e pelos elementos do mapa?',
      opcoes: [
        { t: 'O Sudeste ultrapassou 50% de população urbana antes das outras regiões, e Brasília e as rodovias ajudaram a impulsionar o Centro-Oeste' },
        { t: 'As cinco regiões cruzaram 50% juntas', erro: 'As curvas cruzam a linha de 50% em momentos diferentes. A do Sudeste cruza primeiro.' },
        { t: 'O Centro-Oeste seguiu o mesmo ritmo do Sudeste desde 1950', erro: 'Em 1950 o Centro-Oeste estava perto de 21% e o Sudeste perto de 47%. As curvas começam longe e sobem de modo diferente.' },
      ],
      retorno: 'A primeira comparação. As regiões se urbanizaram em ritmos diferentes, ligados à organização da economia e do território.',
      pista: 'Sobreponha as curvas do Sudeste e do Centro-Oeste e olhe a marca de 50%.',
      retomada: { comparacao: ['Sudeste: passa de 50% entre 1950 e 1960.', 'Centro-Oeste: só passa de 50% depois de 1970.'], pergunta: 'Qual das duas curvas cruzou a marca de 50% primeiro?',
        opcoes: [{ t: 'A do Sudeste' }, { t: 'A do Centro-Oeste', erro: 'Em 1970 ela ainda estava pouco abaixo de 50%.' }] } }] },

  { id: 'c4', titulo: 'Quando duas cidades passam a formar uma mancha contínua?', curto: 'As cidades se encontram', escala: 'rede', nivel: 4,
    observar: 'Faça os bairros crescerem. Depois ligue e desligue as três camadas: mancha urbana, fluxos e limites.',
    narracao: 'Quando as áreas construídas se encontram, há conurbação. Os limites entre os municípios continuam existindo. Algumas atividades do dia a dia atravessam a divisa.',
    tarefas: [{ id: 'crescer', texto: 'Fazer os bairros crescerem' }, { id: 'mancha', texto: 'Ver a mancha urbana' }, { id: 'fluxos', texto: 'Ver os fluxos' }, { id: 'limites', texto: 'Ver os limites' }, { id: 'cartoes', texto: 'Abrir os cartões de conceitos e datas' }],
    legenda: [{ forma: 'area', cor: '#ff2e88', texto: 'Mancha urbana' }, { forma: 'seta', cor: '#00d0d9', texto: 'Ônibus que cruza a divisa todo dia' }, { forma: 'tracejado', cor: '#ffd400', texto: 'Limite municipal' }],
    perguntas: [
      { id: 'q4a', texto: 'Que evidência mostra a conurbação?',
        opcoes: [
          { t: 'A área construída tornou-se contínua através da divisa' },
          { t: 'Dois ônibus cruzaram a divisa', erro: 'O ônibus mostra deslocamento entre os municípios. Ele pode existir mesmo com as cidades separadas.' },
          { t: 'Os limites municipais desapareceram', erro: 'Ligue a camada de limites: a linha tracejada continua lá.' },
        ],
        retorno: 'A continuidade da área construída. Os ônibus mostram integração por deslocamentos, e os limites continuam existindo.',
        pista: 'Use a vista de cima: veja onde as construções se encontram.',
        retomada: { comparacao: ['Mancha urbana: mostra onde há construções.', 'Fluxos: mostram por onde as pessoas se deslocam.'], pergunta: 'Qual camada mostra se as construções se encontraram?',
          opcoes: [{ t: 'A mancha urbana' }, { t: 'A dos fluxos', erro: 'Os fluxos mostram viagens, e não onde há construções.' }] } },
      { id: 'q4b', texto: 'Uma linha de ônibus atende moradores dos dois municípios. O que a cena sugere?',
        opcoes: [
          { t: 'Planejar o serviço em conjunto' },
          { t: 'Cada município planejar somente os trechos dentro de seus limites', erro: 'A viagem não termina na divisa. Planejar só um pedaço pode deixar o trajeto sem encaixe.' },
          { t: 'Redesenhar a divisa antes de prestar o serviço', erro: 'A cena mostra o serviço funcionando com a divisa no mesmo lugar.' },
        ],
        retorno: 'Planejar o serviço em conjunto. A viagem cotidiana atravessa a divisa, então o planejamento precisa considerar o trajeto inteiro.',
        pista: 'Siga a rota do ônibus do começo ao fim e veja por quantos municípios ela passa.',
        retomada: { comparacao: ['A rota começa em um município e termina no outro.', 'O limite administrativo corta essa rota ao meio.'], pergunta: 'O passageiro precisa do trajeto inteiro ou só de uma metade?',
          opcoes: [{ t: 'Do trajeto inteiro' }, { t: 'Só de uma metade', erro: 'Com uma metade, ele não chega ao destino.' }] } },
    ] },

  { id: 'c5', titulo: 'Quando o bairro cresce e os serviços ficam para trás', curto: 'Serviços desiguais', escala: 'bairro', nivel: 5,
    observar: 'Abra uma camada por vez, acompanhe um morador e marque três problemas concretos.',
    narracao: 'Os dois bairros fazem parte da mesma cidade. O lugar onde a pessoa mora, a infraestrutura que chegou até ali e as decisões de planejamento mudam o acesso aos serviços.',
    tarefas: [{ id: 'moradia', texto: 'Abrir a camada Moradia' }, { id: 'mobilidade', texto: 'Abrir a camada Mobilidade' }, { id: 'servicos', texto: 'Abrir a camada Serviços' }, { id: 'morador', texto: 'Acompanhar um morador' }, { id: 'tres', texto: 'Marcar três problemas' }],
    legenda: [{ forma: 'tracejado', cor: '#ffd400', texto: 'Caminho do morador' }, { forma: 'linha', cor: '#00d0d9', texto: 'Linha de ônibus' }, { forma: 'linha', cor: '#7ee8ff', texto: 'Rede de esgoto' }, { forma: 'linha', cor: '#7a4a1e', texto: 'Esgoto a céu aberto' }, { forma: 'ponto', cor: '#ff2e88', texto: 'Problema para marcar' }],
    perguntas: [{ id: 'q5', texto: 'Qual diagnóstico é comprovado pelas camadas desta cena?',
      opcoes: [
        { t: 'O bairro Alto da Pedra tem poucas moradias adequadas, acesso limitado ao ônibus e ruas sem coleta de esgoto' },
        { t: 'Os dois bairros têm a mesma cobertura de serviços', erro: 'A camada Serviços mostra rede de esgoto, escola e unidade de saúde de um lado, e não do outro.' },
        { t: 'O único problema observado é a distância da fábrica', erro: 'As camadas mostram vários problemas: moradia, ônibus e esgoto, por exemplo.' },
      ],
      retorno: 'O diagnóstico que combina moradia, transporte e saneamento.',
      pista: 'Ligue uma camada por vez e veja onde cada dificuldade aparece.',
      retomada: { comparacao: ['Jardim das Flores: rede de esgoto, ônibus frequente, escola e saúde perto.', 'Alto da Pedra: esgoto a céu aberto, um ponto de ônibus distante e muitas moradias precárias.'], pergunta: 'Os dois bairros têm o mesmo acesso aos serviços?',
        opcoes: [{ t: 'Não, o acesso é desigual' }, { t: 'Sim, é o mesmo', erro: 'Releia a comparação entre os dois bairros.' }] } }] },

  { id: 'c6', titulo: 'O que acontece com o esgoto e os resíduos?', curto: 'Esgoto e lixo', escala: 'bairro', nivel: 5,
    observar: 'Abra o corte do subsolo e siga os quatro caminhos até o fim. Repare onde cada um termina.',
    narracao: 'Coletar o esgoto é transportar. Tratar é reduzir os contaminantes antes de lançar na natureza. Com o lixo, separar os recicláveis recupera materiais, e os rejeitos precisam de um aterro sanitário, que tem estruturas de proteção.',
    tarefas: [{ id: 'esg1', texto: 'Esgoto sem tratamento' }, { id: 'esg2', texto: 'Esgoto com tratamento' }, { id: 'lixao', texto: 'Resíduos até o lixão' }, { id: 'aterro', texto: 'Triagem e aterro sanitário' }],
    legenda: [{ forma: 'seta', cor: '#a85a1e', texto: 'Esgoto bruto' }, { forma: 'seta', cor: '#4fd6ff', texto: 'Efluente após tratamento' }, { forma: 'seta', cor: '#b44dff', texto: 'Chorume' }, { forma: 'linha', cor: '#ffd400', texto: 'Captação de gases' }, { forma: 'linha', cor: '#111', texto: 'Manta impermeabilizante' }],
    textos: {
      esg1: 'Casa, tubulação e rio. Há cano, mas o esgoto chega ao rio sem tratamento e leva contaminantes.',
      esg2: 'Casa, rede coletora, estação de tratamento e só então o lançamento. A estação reduz os contaminantes.',
      lixao: 'No lixão, o chorume infiltra no solo e pode alcançar a água subterrânea. Os gases escapam e animais são atraídos.',
      aterro: 'Os recicláveis vão para a triagem. Os rejeitos vão para o aterro sanitário, com manta impermeabilizante, drenagem do chorume e captação de gases.',
    },
    perguntas: [
      { id: 'q6a', texto: 'A prefeitura instalou canos, mas eles despejam esgoto diretamente no rio. Qual etapa falta?',
        opcoes: [
          { t: 'Tratamento em estação' },
          { t: 'Construção de uma nova avenida', erro: 'A avenida não muda o que chega ao rio. No caminho 1, o problema está no que o cano despeja.' },
          { t: 'Triagem de recicláveis', erro: 'A triagem é para os resíduos sólidos. A pergunta é sobre o esgoto.' },
        ],
        retorno: 'Tratamento em estação. A rede transporta o esgoto. O tratamento reduz os contaminantes antes do lançamento.',
        pista: 'Compare o ponto em que cada caminho de esgoto chega ao rio.',
        retomada: { comparacao: ['Caminho 1: casa, cano, rio.', 'Caminho 2: casa, rede, estação de tratamento, rio.'], pergunta: 'O que o caminho 2 tem e o caminho 1 não tem?',
          opcoes: [{ t: 'A estação de tratamento' }, { t: 'O rio', erro: 'Os dois caminhos chegam ao rio.' }] } },
      { id: 'q6b', texto: 'Qual combinação reduz o descarte inadequado dos resíduos mostrados?',
        opcoes: [
          { t: 'Coleta seletiva e triagem dos recicláveis, com aterro sanitário para os rejeitos' },
          { t: 'Misturar tudo e ampliar o lixão', erro: 'No lixão, o chorume alcança o solo sem controle. Ampliá-lo aumenta o problema.' },
          { t: 'Levar os resíduos com a água da chuva para longe do bairro', erro: 'O lixo não desaparece: ele vai parar em rios e em outros lugares.' },
        ],
        retorno: 'Triagem e destinação adequada. A triagem recupera materiais, e o aterro dispõe de estruturas para reduzir a contaminação.',
        pista: 'Veja onde termina cada caminho dos resíduos: no lixão, na triagem ou no aterro.',
        retomada: { comparacao: ['Lixão: sem manta e sem drenagem.', 'Aterro sanitário: manta, drenagem do chorume e captação de gases.'], pergunta: 'Onde há proteção para o solo?',
          opcoes: [{ t: 'No aterro sanitário' }, { t: 'No lixão', erro: 'No lixão, o líquido infiltra no solo.' }] } },
    ] },

  { id: 'c7', titulo: 'Por que algumas atividades vão para cidades menores?', curto: 'Atividades se espalham', escala: 'rede', nivel: 5,
    observar: 'A partir do fim dos anos 1990 e início dos anos 2000, uma empresa compara a metrópole com uma cidade média. Toque nos fatores e depois mude a unidade de lugar.',
    narracao: 'Esse processo é chamado de desconcentração. Parte das atividades vai para outros centros urbanos. As metrópoles continuam importantes e ainda concentram grandes centros de decisão. O capítulo cita uma fábrica de veículos em Goiana, Pernambuco, como exemplo de desconcentração industrial.',
    tarefas: [{ id: 'terreno', texto: 'Comparar o custo do terreno' }, { id: 'rodovia', texto: 'Comparar o acesso rodoviário' }, { id: 'incentivo', texto: 'Comparar os incentivos fiscais' }, { id: 'mover', texto: 'Mudar a fábrica de lugar' }],
    legenda: [{ forma: 'seta', cor: '#ffd400', texto: 'Trabalhadores' }, { forma: 'seta', cor: '#00d0d9', texto: 'Mercadorias' }, { forma: 'ponto', cor: '#ff2e88', texto: 'Sede e serviços especializados' }],
    textos: {
      terreno: 'No cenário, o terreno na metrópole é caro; na cidade média, é mais barato.',
      rodovia: 'No cenário, a cidade média tem acesso por rodovia, o que facilita levar peças e produtos.',
      incentivo: 'No cenário, o governo oferece incentivos fiscais (redução de impostos) para atrair a unidade. Essa disputa entre lugares é chamada de guerra fiscal.',
      mover: 'A unidade de produção muda para a cidade média e surgem fluxos de trabalhadores e de mercadorias. A sede e os serviços especializados ficam na metrópole.',
    },
    perguntas: [{ id: 'q7', texto: 'O que a mudança da fábrica exemplifica?',
      opcoes: [
        { t: 'A dispersão de parte das atividades econômicas para outros centros urbanos' },
        { t: 'Um deslocamento do campo para a cidade', erro: 'A fábrica saiu de uma cidade para outra cidade. Nada partiu do campo.' },
        { t: 'O encontro físico das áreas construídas de dois municípios', erro: 'Isso é conurbação. A cidade média continua separada da metrópole.' },
      ],
      retorno: 'A dispersão de atividades econômicas. A cidade que recebe a fábrica ganha novas atividades, enquanto a metrópole mantém funções importantes na rede urbana.',
      pista: 'Compare onde ficou a fábrica e onde ficaram a sede e os serviços especializados.',
      retomada: { comparacao: ['A unidade de produção foi para a cidade média.', 'A sede e os serviços especializados ficaram na metrópole.'], pergunta: 'Todas as atividades saíram da metrópole?',
        opcoes: [{ t: 'Não, só parte delas' }, { t: 'Sim, todas', erro: 'A sede e os serviços especializados continuam lá.' }] } }] },

  { id: 'c8', titulo: 'Conselho da cidade', curto: 'Conselho da cidade', escala: 'bairro', nivel: 5, desafio: true,
    observar: 'Volte ao bairro. Com seis créditos, escolham o que fazer primeiro e onde.',
    narracao: 'Não existe um único plano certo. Um bom plano parte de problemas visíveis, liga cada ação a um problema, respeita o orçamento e explica o que ficará para depois.',
    tarefas: [], legenda: [{ forma: 'area', cor: '#ffd400', texto: 'Ruas atendidas pela ação' }, { forma: 'ponto', cor: '#ff2e88', texto: 'Problema ainda sem ação' }], perguntas: [] },
];

// ---------- problemas e ações do bairro ----------
export const PROBLEMAS = [
  { id: 'esgoto', nome: 'Esgoto a céu aberto que chega ao rio', camada: 'servicos', evidencia: 'A linha marrom sai das casas do Alto da Pedra e termina no rio. Não há rede coletora nesse bairro.' },
  { id: 'onibus', nome: 'Pouco acesso ao ônibus', camada: 'mobilidade', evidencia: 'O Alto da Pedra tem um único ponto, distante das casas, e o ônibus passa poucas vezes.' },
  { id: 'lixo', nome: 'Lixo acumulado, sem separação', camada: 'servicos', evidencia: 'Há montes de resíduos misturados nas ruas e perto do rio.' },
  { id: 'moradia', nome: 'Moradias precárias', camada: 'moradia', evidencia: 'No Alto da Pedra há casas apertadas, sem acabamento, algumas na beira do rio.' },
  { id: 'distancia', nome: 'Escola e unidade de saúde distantes', camada: 'servicos', evidencia: 'A escola e a unidade de saúde ficam no outro bairro. O caminho do morador é longo.' },
];

export const CREDITOS_PLANO = 6;
export const ACOES = [
  { id: 'rede', nome: 'Ampliar a coleta e o tratamento de esgoto', custo: 3, problema: 'esgoto',
    locais: [{ id: 'alto', nome: 'Ruas do Alto da Pedra', atende: true, efeito: 'A rede com tratamento atende as ruas destacadas e reduz o lançamento de esgoto no rio.' },
      { id: 'jardim', nome: 'Ruas do Jardim das Flores', atende: false, efeito: 'Essas ruas já têm rede. O esgoto a céu aberto do Alto da Pedra continua chegando ao rio.' }] },
  { id: 'onibus', nome: 'Melhorar o acesso ao ônibus', custo: 2, problema: 'onibus',
    locais: [{ id: 'alto', nome: 'Linha e pontos no Alto da Pedra', atende: true, efeito: 'Os pontos ficam mais perto e as viagens mais frequentes nas ruas destacadas. O trajeto até a escola continua longo.' },
      { id: 'jardim', nome: 'Reforço no Jardim das Flores', atende: false, efeito: 'O bairro que já tinha ônibus ganha reforço. Quem mora no Alto da Pedra continua com um ponto distante.' }] },
  { id: 'seletiva', nome: 'Implantar coleta seletiva e triagem', custo: 2, problema: 'lixo',
    locais: [{ id: 'alto', nome: 'Alto da Pedra, com ponto de triagem', atende: true, efeito: 'As ruas destacadas passam a ter coleta e separação. Os rejeitos ainda precisam de destino adequado.' },
      { id: 'jardim', nome: 'Somente no Jardim das Flores', atende: false, efeito: 'A separação melhora ali, mas os montes de lixo do Alto da Pedra continuam.' }] },
  { id: 'casas', nome: 'Qualificar moradias em um trecho atendido por infraestrutura', custo: 3, problema: 'moradia',
    locais: [{ id: 'alto', nome: 'Trecho do Alto da Pedra junto à rua com água, energia e acesso', atende: true, efeito: 'As moradias do trecho destacado melhoram. As casas fora dele ainda precisam de intervenção.' },
      { id: 'jardim', nome: 'Trecho do Jardim das Flores', atende: false, efeito: 'As moradias dali já eram adequadas. As precárias do Alto da Pedra continuam.' }] },
];

export const ESQUEMA = {
  pecas: {
    ind: 'Industrialização e oferta de empregos urbanos', mec: 'Mecanização e concentração da terra', exodo: 'Êxodo rural', aumento: 'Aumento da população urbana', demanda: 'Maior demanda por moradia, transporte e saneamento',
    conurbacao: 'Conurbação e planejamento entre municípios', desconc: 'Em período posterior: desconcentração das atividades econômicas',
  },
  lugares: [
    { id: 'a', rotulo: 'Causa 1', aceita: ['ind', 'mec'] }, { id: 'b', rotulo: 'Causa 2', aceita: ['ind', 'mec'] },
    { id: 'c', rotulo: 'Leva a', aceita: ['exodo'] }, { id: 'd', rotulo: 'Que leva a', aceita: ['aumento'] }, { id: 'e', rotulo: 'Que gera', aceita: ['demanda'] },
    { id: 'f', rotulo: 'Ramo: cidades que se encontram', aceita: ['conurbacao'] }, { id: 'g', rotulo: 'Ramo: período posterior', aceita: ['desconc'] },
  ],
};

export const FONTES = [
  { dado: 'População urbana e rural, 1950 e 2010 (milhões)', ano: 'Censos de 1950 e 2010', fonte: 'IBGE, em Geografia 7, Livro 1, cap. 22, p. 134.' },
  { dado: 'Percentual urbano: 36% (1950), 45% (1960), 56% (1970) e 84% (2010)', ano: 'Censos de 1950 a 2010', fonte: 'IBGE, em gráfico reproduzido no cap. 22, p. 143.' },
  { dado: 'Urbanização por grande região (valores aproximados, lidos no gráfico)', ano: 'Censos de 1950 a 2010', fonte: 'IBGE, em gráfico do cap. 22, p. 135.' },
  { dado: 'Oito regiões metropolitanas instituídas', ano: '1973', fonte: 'Lei Complementar nº 14, de 8 de junho de 1973.', url: 'https://planalto.gov.br/ccivil_03/leis/lcp/lcp14.htm' },
  { dado: 'Região Metropolitana do Rio de Janeiro instituída', ano: '1974', fonte: 'Lei Complementar nº 20, de 1º de julho de 1974.', url: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp20.htm' },
  { dado: 'Definição de região metropolitana', ano: 'Constituição de 1988', fonte: 'Constituição Federal, art. 25, § 3º.', url: 'https://planalto.gov.br/ccivil_03/constituicao/constituicaocompilado.htm' },
  { dado: 'São Paulo, Grande Metrópole Nacional; Brasília e Rio de Janeiro, Metrópoles Nacionais', ano: 'REGIC 2018', fonte: 'IBGE, Regiões de Influência das Cidades.', url: 'https://www.ibge.gov.br/geociencias/cartas-e-mapas/redes-geograficas/15798-regioesde-influencia-dascidades.html' },
  { dado: 'Causas do êxodo rural, ritmos regionais, saneamento, resíduos, desconcentração e exemplo de Goiana (PE)', ano: 'Edição usada pela turma', fonte: 'Geografia 7, Livro 1, cap. 22, p. 134 a 141.' },
];
export const CREDITOS = 'Maquete e ilustrações em estilo de arte urbana, feitas por código. Biblioteca three.js 0.160.0 (licença MIT). Sem cadastro. As respostas ficam só neste aparelho.';
