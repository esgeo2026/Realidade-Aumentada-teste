// ============================ CONTEÚDO ============================
// O professor pode mudar os textos deste arquivo sem mexer no programa.

export const CONCEITO = 'Bacia hidrográfica é o conjunto de terras drenadas por um rio principal e seus afluentes.';

export const ROTULOS = {
  nascente: { nome: 'Nascente', texto: 'Lugar onde a água que está no subsolo aparece na superfície e começa um curso de água.' },
  afluente: { nome: 'Afluente', texto: 'Rio ou córrego que deságua em outro rio. Na vista de cima, os afluentes lembram as nervuras laterais de uma folha.' },
  confluencia: { nome: 'Confluência', texto: 'Ponto de encontro de dois cursos de água. Depois dele, a água dos dois segue junta.' },
  principal: { nome: 'Rio principal', texto: 'Rio que recebe os afluentes e leva a água até a saída da bacia. É a nervura central da folha.' },
  divisor: { nome: 'Divisor de águas', texto: 'Linha que passa pelas cristas e pontos altos. De um lado, a água escoa para esta bacia. Do outro, vai para outra bacia.' },
  mataciliar: { nome: 'Mata ciliar', texto: 'Vegetação das margens dos rios e das nascentes. Ajuda a proteger as margens, a infiltrar a água e a segurar o solo.' },
  exutorio: { nome: 'Exutório', texto: 'Ponto em que o rio principal deixa a área da bacia. O rio continua depois dele, como mostra a seta de saída.' },
  montante: { nome: 'Montante', texto: 'A partir do ponto marcado no rio, montante é o lado de onde a água vem, em direção às nascentes.' },
  jusante: { nome: 'Jusante', texto: 'A partir do ponto marcado no rio, jusante é o lado para onde a água vai, em direção à saída.' },
  cultivo: { nome: 'Cultivo', texto: 'Área de plantação na planície. Em uma cheia, a água pode chegar até aqui.', extra: true },
  casas: { nome: 'Casas', texto: 'Pequeno núcleo de moradias em um terreno um pouco mais alto, ao lado da planície.', extra: true },
  estrada: { nome: 'Estrada', texto: 'Estrada que chega ao núcleo de casas. Ela cruza o divisor de águas.', extra: true },
  soloexposto: { nome: 'Solo exposto', texto: 'Área sem cobertura vegetal. Em geral, nela infiltra menos água, escoa mais e a erosão aumenta. Nesta simulação, o efeito local não é calculado.', extra: true },
};

export const GOTA = {
  encosta: 'A gota caiu em uma encosta, dentro do divisor. Parte da água infiltra. A que escoa desce para a área mais baixa.',
  afluente: 'A gota chegou a um afluente e segue a descida do vale.',
  principal: 'Na confluência, a água entrou no rio principal. Agora ela segue para jusante.',
  saida: 'A gota chegou ao exutório: o rio principal deixa esta bacia e continua o seu caminho.',
  fora: 'Agora outra gota caiu do lado de fora do divisor. Ela desce no sentido oposto e vai para outra bacia.',
  fim: 'Compare: duas gotas caíram perto uma da outra, mas o divisor de águas levou cada uma para uma bacia diferente.',
};

export const TEXTO_DIVISOR = 'A linha amarela tracejada é o <strong>divisor de águas</strong>. Ela passa pelos pontos altos. A seta azul mostra a água que desce para dentro desta bacia. A seta laranja mostra a água que vai para fora.';

export const TEXTO_CORTE = 'O corte atravessa a planície no lugar marcado pela linha vermelha da maquete. As três linhas tracejadas são as três alturas da água.';

export const DESAFIO = {
  divisor: { pedido: '1 de 3. Toque na linha do divisor de águas (os nomes ficam escondidos).', certo: 'Isso mesmo. Esse ponto está no divisor de águas.', errado: 'Ainda não. Procure a linha que passa pelos pontos mais altos, em volta da bacia.' },
  exutorio: { pedido: '2 de 3. Siga um afluente com os olhos, de uma encosta até onde a água deixa a bacia. Toque nesse ponto de saída.', certo: 'Isso mesmo. Esse é o exutório.', errado: 'Ainda não. Siga o rio no sentido da descida até ele atravessar o limite da bacia.' },
  atraso: {
    pergunta: '3 de 3. Por que o rio pode continuar subindo depois que a chuva diminui?',
    opcoes: [
      'Porque a água das encostas e dos afluentes ainda está chegando ao rio principal.',
      'Porque a água sobe do exutório em direção às nascentes.',
      'Porque as nuvens guardam água dentro do rio.',
    ],
    certa: 0,
    retorno: 'A água leva um tempo para escoar pelas encostas, entrar nos afluentes e chegar ao rio principal. Explique agora com as suas palavras para o seu grupo.',
  },
};

export const AVISO = 'Simulação qualitativa. Bacia fictícia, relevo exagerado, tempo acelerado.';
export const CREDITOS = 'Maquete 3D feita por código para esta atividade. Bibliotecas three.js 0.160.0 e MindAR 1.2.5 (licença MIT). Nenhum dado do aluno é coletado.';

// Quiz: "certa" é a posição da resposta correta (a primeira é 0).
export const QUIZ = [
  { tema: 'Bacia hidrográfica', pergunta: 'O que é uma bacia hidrográfica?', certa: 1,
    opcoes: ['Um lago grande onde vários rios param.', 'O conjunto de terras drenadas por um rio principal e seus afluentes.', 'Apenas o leito do rio principal.'],
    retorno: 'A bacia inclui as encostas, os afluentes e o rio principal, dentro do divisor de águas.' },
  { tema: 'Divisor de águas', pergunta: 'Para que serve a ideia de divisor de águas?', certa: 0,
    opcoes: ['Mostra os pontos altos que separam a água de uma bacia da água de outra.', 'Mostra o ponto mais fundo do rio.', 'Mostra onde a água do mar encontra o rio.'],
    retorno: 'De um lado do divisor a água escoa para uma bacia. Do outro lado, vai para outra.' },
  { tema: 'Montante e jusante', pergunta: 'Uma casa está a jusante de uma fábrica, no mesmo rio. O que isso quer dizer?', certa: 2,
    opcoes: ['A casa fica mais perto da nascente que a fábrica.', 'A casa fica em outra bacia.', 'A água passa pela fábrica antes de chegar à casa.'],
    retorno: 'Jusante é o lado para onde a água vai. O que é lançado no rio pode chegar a quem está a jusante.' },
  { tema: 'Mata ciliar', pergunta: 'Por que é importante preservar a mata ciliar?', certa: 0,
    opcoes: ['Ela protege as margens, ajuda a água a infiltrar e segura o solo.', 'Ela faz o rio correr em direção à nascente.', 'Ela impede que chova na bacia.'],
    retorno: 'Sem essa vegetação, mais terra pode ser levada para dentro do rio.' },
  { tema: 'Nascentes', pergunta: 'Qual atitude ajuda a proteger uma nascente?', certa: 1,
    opcoes: ['Retirar a vegetação em volta para a água aparecer melhor.', 'Manter a vegetação em volta e não jogar lixo nem esgoto ali.', 'Cobrir a área com cimento.'],
    retorno: 'A nascente depende da água que infiltra no solo e precisa ficar livre de poluição.' },
  { tema: 'Cidade e chuva', pergunta: 'O que tende a acontecer quando o solo de uma área é coberto por asfalto e concreto?', certa: 2,
    opcoes: ['Mais água infiltra no solo.', 'A chuva diminui.', 'Menos água infiltra e mais água escoa depressa para os rios.'],
    retorno: 'Com mais escoamento rápido, aumenta o risco de alagamentos e cheias.' },
  { tema: 'Poluição', pergunta: 'Por que o lixo jogado na rua pode chegar a um rio distante?', certa: 0,
    opcoes: ['Porque a chuva pode levá-lo pelas galerias e pelas encostas até os cursos de água.', 'Porque o rio sobe até as ruas todos os dias.', 'Porque o lixo evapora e cai no rio.'],
    retorno: 'Tudo o que está na bacia pode acabar no rio. Cuidar da rua também é cuidar da água.' },
  { tema: 'Uso da água', pergunta: 'Qual atitude economiza água no dia a dia?', certa: 1,
    opcoes: ['Lavar a calçada com a mangueira aberta.', 'Fechar a torneira enquanto escova os dentes.', 'Deixar um vazamento para consertar no ano que vem.'],
    retorno: 'Evitar desperdício e consertar vazamentos ajuda a conservar a água.' },
  { tema: 'Responsabilidade', pergunta: 'Quem deve cuidar da água de uma bacia hidrográfica?', certa: 2,
    opcoes: ['Somente quem mora perto do exutório.', 'Somente quem planta.', 'Poder público, empresas e moradores de toda a bacia.'],
    retorno: 'A água liga lugares diferentes, por isso o cuidado precisa ser de todos, cada um com a sua parte.' },
];
