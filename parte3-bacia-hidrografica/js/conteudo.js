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
