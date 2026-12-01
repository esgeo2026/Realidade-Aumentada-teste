// ============================ CONTEÚDO ============================
// O professor muda só este arquivo. ATENÇÃO: o roteiro histórico e as referências do capítulo
// não foram enviados. Este texto precisa ser conferido com o capítulo antes de ir para a aula.
// Em cada pergunta, a PRIMEIRA opção de "opcoes" é a correta (a tela embaralha a ordem).
// Cada opção errada tem a sua pista.

export const TITULO = 'Brasil Imperial, 1822 a 1889';

export const PERIODOS = [
  { id: 'primeiro', nome: 'Primeiro Reinado', anos: '1822 a 1831', cor: '#6b2c91', de: -0.5, ate: -0.25,
    abertura: 'Forma-se a monarquia brasileira. Observe quem concentra o poder e quem resiste a essa centralização.',
    comecar: 'Começar pelo cartão da Independência',
    cena: ['dom-pedro-i', 'constituicao-selos', 'coroa'] },
  { id: 'regencia', nome: 'Regência', anos: '1831 a 1840', cor: '#e7a900', de: -0.25, ate: 0.065,
    abertura: 'O herdeiro é uma criança. Regentes governam, as províncias disputam autonomia e acontecem revoltas.',
    comecar: 'Começar a Regência',
    cena: ['herdeiro', 'mesa-regentes', 'mapa'],
    mapa: true },
  { id: 'segundo', nome: 'Segundo Reinado', anos: '1840 a 1889', cor: '#17783f', de: 0.065, ate: 0.5,
    abertura: 'Começa o governo de D. Pedro II. Acompanhe três temas: o Parlamento (poder político), o café e a ferrovia (economia e trabalho) e a imprensa (abolicionismo e republicanismo). Veja que duas faixas de revolta continuam.',
    comecar: 'Começar o Segundo Reinado',
    cena: ['pedro-ii-jovem', 'urna', 'cafe', 'prensa'] },
];

// u e v: posição do detalhe na colagem (0 a 1, da esquerda para a direita e de cima para baixo).
export const CARTOES = [
  // ---------------- Primeiro Reinado ----------------
  { id: 'independencia', periodo: 0, ano: 1822, data: '1822', titulo: 'Independência', cena: 'independencia', peca: 'dom-pedro-i', pecaNome: 'recorte de D. Pedro I', semDestaque: true,
    detalhe: { u: 0.81, v: 0.30, nome: 'A espada erguida', texto: 'Esta colagem é uma ilustração feita hoje. Ela ajuda a imaginar a cena, mas não é um registro do que aconteceu em 1822.' },
    oque: 'Em 7 de setembro de 1822, D. Pedro rompeu com Portugal. Em seguida, tornou-se D. Pedro I, imperador do Brasil.',
    porque: 'O Brasil se tornou uma monarquia independente. A escravidão permaneceu. A separação também teve guerra em algumas províncias, como a Bahia.',
    pergunta: { tipo: 'Comparação', texto: 'Compare: o que mudou e o que permaneceu com a Independência?',
      opcoes: [
        { t: 'O Brasil se separou de Portugal, mas a escravidão permaneceu.' },
        { t: 'O Brasil se separou de Portugal e a escravidão acabou.', pista: 'Releia "Por que isso importa?". Uma coisa continuou.' },
        { t: 'O Brasil se tornou uma república com presidente.', pista: 'Observe o título que D. Pedro recebeu.' },
      ],
      retorno: 'A Independência criou um país separado de Portugal e governado por um imperador. A escravidão continuou.' },
    retomada: { explicacao: 'Independência é a separação de Portugal. O novo país escolheu a monarquia, e a escravidão não foi abolida.',
      pergunta: 'Quem passou a chefiar o Brasil independente?', opcoes: [{ t: 'Um imperador' }, { t: 'Um presidente', pista: 'O novo país era uma monarquia.' }] } },

  { id: 'constituicao', periodo: 0, ano: 1824, data: '1824', titulo: 'Constituição', cena: 'constituicao', peca: 'constituicao-selos', pecaNome: 'documento com selos',
    detalhe: { u: 0.79, v: 0.69, nome: 'O selo do imperador', texto: 'Nesta colagem, os quatro selos representam os quatro poderes: Legislativo, Executivo, Judicial e Moderador. O selo destacado representa o poder do imperador, o Moderador.' },
    oque: 'Em 1824, D. Pedro I outorgou a Constituição: ela foi imposta pelo imperador. No ano anterior, ele havia fechado a Assembleia Constituinte.',
    porque: 'Além dos poderes Legislativo, Executivo e Judicial, a Constituição criou o Poder Moderador, exercido pelo imperador. Com ele, o imperador podia, por exemplo, dissolver a Câmara dos Deputados.',
    pergunta: { tipo: 'Causa e consequência', texto: 'Qual elemento da Constituição ampliava a capacidade de D. Pedro I de intervir na política?',
      opcoes: [
        { t: 'O Poder Moderador' },
        { t: 'O Poder Judicial', pista: 'Os juízes julgam. Procure o poder que era do imperador: veja o selo destacado.' },
        { t: 'O Poder Legislativo', pista: 'Era o poder das leis, com deputados e senadores. Veja o selo do imperador no cartão.' },
      ],
      retorno: 'O Poder Moderador dava ao imperador instrumentos para intervir no funcionamento dos demais poderes.' },
    retomada: { explicacao: 'A Constituição criou um quarto poder. Ele ficava nas mãos do imperador e permitia agir sobre os outros três.',
      pergunta: 'Quem exercia o Poder Moderador?', opcoes: [{ t: 'O imperador' }, { t: 'Os deputados', pista: 'Os deputados podiam até ter a Câmara dissolvida por esse poder.' }] } },

  { id: 'equador', periodo: 0, ano: 1824, data: '1824', titulo: 'Confederação do Equador', cena: 'equador', peca: null, pecaNome: 'recorte da cena',
    detalhe: { u: 0.71, v: 0.45, nome: 'O religioso em destaque', texto: 'A figura remete a Frei Caneca, um dos líderes do movimento. É uma ilustração feita hoje, e não um retrato de época.' },
    oque: 'Ainda em 1824, a partir de Pernambuco, grupos de províncias do Nordeste se rebelaram e defenderam um governo republicano com mais autonomia para as províncias.',
    porque: 'Foi uma resistência à centralização do poder. O governo reprimiu o movimento. Frei Caneca foi condenado à morte e executado em 1825.',
    mapa: { destaque: ['pe'] },
    pergunta: { tipo: 'Localização', texto: 'No mapa, qual letra indica a província de onde partiu a Confederação do Equador?', mapa: { letras: { A: 'pe', B: 'rs', C: 'pa' } },
      opcoes: [
        { t: 'Letra A' },
        { t: 'Letra B', pista: 'Esse ponto fica no extremo Sul. O cartão fala no Nordeste. Toque em "Ver pista" e volte ao mapa.' },
        { t: 'Letra C', pista: 'Esse ponto fica no Norte. Procure Pernambuco no mapa do cartão.' },
      ],
      retorno: 'A letra A marca Pernambuco, no Nordeste, de onde partiu a resistência à centralização.' },
    retomada: { explicacao: 'O movimento partiu de Pernambuco, no Nordeste, e contestou o poder concentrado no imperador.',
      pergunta: 'De qual província partiu o movimento?', opcoes: [{ t: 'Pernambuco' }, { t: 'Rio de Janeiro', pista: 'Ali ficava o governo contestado.' }] } },

  { id: 'abdicacao', periodo: 0, ano: 1831, data: '1831', titulo: 'Abdicação', cena: 'abdicacao', peca: 'trono', pecaNome: 'trono', transicao: true, avancar: 'Abrir a Regência',
    detalhe: { u: 0.15, v: 0.43, nome: 'A criança ao lado do trono', texto: 'A criança representa o herdeiro, o futuro D. Pedro II.' },
    oque: 'Em 7 de abril de 1831, D. Pedro I abdicou: deixou o trono para o filho e foi para a Europa. O herdeiro tinha cinco anos.',
    porque: 'O governo estava desgastado por disputas políticas, problemas econômicos e pela Guerra da Cisplatina (1825 a 1828), que terminou com a independência do Uruguai. O trono continuou, mas a criança ainda não podia governar.',
    pergunta: { tipo: 'Causa e consequência', texto: 'Por que o Brasil passou a ser governado por regentes depois da abdicação?',
      opcoes: [
        { t: 'Porque o herdeiro ainda era criança.' },
        { t: 'Porque o Brasil deixou de ser uma monarquia.', pista: 'O trono continuou a existir. Observe quem aparece ao lado dele.' },
        { t: 'Porque Portugal voltou a governar o Brasil.', pista: 'A separação de 1822 continuou valendo. Pense na idade do herdeiro.' },
      ],
      retorno: 'D. Pedro II tinha cinco anos. Os regentes exerceram o governo durante sua menoridade.' },
    retomada: { explicacao: 'Quando o herdeiro do trono é muito novo, outras pessoas governam em nome dele. Elas são os regentes.',
      pergunta: 'Qual era a idade do herdeiro em 1831?', opcoes: [{ t: '5 anos' }, { t: '25 anos', pista: 'Releia a última frase de "O que aconteceu?".' }] } },

  // ---------------- Regência ----------------
  { id: 'ato', periodo: 1, ano: 1834, data: '1834', titulo: 'Ato Adicional', cena: 'ato-adicional', peca: 'diploma', pecaNome: 'documento',
    detalhe: { u: 0.23, v: 0.32, nome: 'O documento que se abre', texto: 'O pergaminho representa a reforma da Constituição, chamada Ato Adicional.' },
    oque: 'Em 1834, o Ato Adicional reformou a Constituição. Criou Assembleias Legislativas nas províncias e trocou a regência de três pessoas por um único regente, eleito.',
    porque: 'As províncias ganharam mais espaço para decidir. A disputa entre a autonomia das províncias e o poder central marcou a Regência.',
    pergunta: { tipo: 'Causa e consequência', texto: 'Qual foi uma consequência do Ato Adicional para as províncias?',
      opcoes: [
        { t: 'Passaram a ter Assembleias Legislativas, com mais autonomia.' },
        { t: 'Perderam todo o poder de decidir.', pista: 'Pense na palavra "Assembleias". Elas tiraram ou deram espaço?' },
        { t: 'Tornaram-se países independentes.', pista: 'Ter mais autonomia é diferente de se separar do Brasil.' },
      ],
      retorno: 'As Assembleias provinciais passaram a fazer leis sobre assuntos da própria província.' },
    retomada: { explicacao: 'Uma assembleia legislativa é um grupo que faz leis. Com ela, a província passou a decidir mais coisas.',
      pergunta: 'O que as províncias ganharam em 1834?', opcoes: [{ t: 'Assembleias Legislativas' }, { t: 'Um imperador próprio', pista: 'O Brasil continuou com um só trono.' }] } },

  { id: 'cabanagem', periodo: 1, ano: 1835, data: '1835', titulo: 'Cabanagem e Revolta dos Malês', cena: 'cabanagem', cenaExtra: 'males', peca: null, pecaNome: 'recorte da cena',
    detalhe: { u: 0.17, v: 0.30, nome: 'Casas à beira do rio', texto: 'A paisagem representa o Grão-Pará, no Norte, onde aconteceu a Cabanagem. A segunda colagem representa os Malês, em Salvador.' },
    oque: 'Em 1835, no Grão-Pará, começou a Cabanagem, com grande participação de indígenas, negros e mestiços pobres. Ela durou até 1840. No mesmo ano, em Salvador, africanos, muitos deles muçulmanos, fizeram a Revolta dos Malês contra a escravidão.',
    porque: 'As revoltas da Regência não tiveram os mesmos motivos nem os mesmos participantes. As duas foram reprimidas com violência.',
    mapa: { destaque: ['pa', 'ba'] },
    pergunta: { tipo: 'Interpretação de imagem', texto: 'A primeira colagem mostra casas e um barco à beira de um rio. A qual revolta e a qual lugar o cartão liga essa paisagem?',
      opcoes: [
        { t: 'À Cabanagem, no Grão-Pará' },
        { t: 'À Revolta dos Malês, em Salvador', pista: 'Os Malês estão na segunda colagem. Qual revolta o texto liga ao Grão-Pará?' },
        { t: 'À Confederação do Equador, em Pernambuco', pista: 'Esse movimento foi em 1824. Este cartão é de 1835.' },
      ],
      retorno: 'A paisagem de rio representa o Grão-Pará, onde a população pobre teve grande participação na Cabanagem.' },
    retomada: { explicacao: 'Este cartão tem duas revoltas em lugares diferentes: a Cabanagem no Norte e a dos Malês em Salvador.',
      pergunta: 'Onde aconteceu a Cabanagem?', opcoes: [{ t: 'No Grão-Pará' }, { t: 'Em Salvador', pista: 'Em Salvador aconteceu a Revolta dos Malês.' }] } },

  { id: 'farroupilha', periodo: 1, ano: 1835, data: '1835', titulo: 'Farroupilha', cena: 'farroupilha', peca: null, pecaNome: 'recorte da cena',
    detalhe: { u: 0.36, v: 0.34, nome: 'Os cavaleiros no campo', texto: 'Os cavaleiros e o campo remetem à região da pecuária no Sul.' },
    oque: 'Em 1835, no Rio Grande do Sul, começou a Farroupilha, liderada principalmente por estancieiros, que eram grandes criadores de gado. Os rebeldes chegaram a proclamar uma república. A guerra durou até 1845.',
    porque: 'Entre as queixas estavam os impostos, que prejudicavam a venda do charque da região. Os rebeldes também queriam mais autonomia.',
    mapa: { destaque: ['rs'] },
    pergunta: { tipo: 'Localização', texto: 'No mapa, qual letra indica a região da Farroupilha?', mapa: { letras: { A: 'pa', B: 'rs', C: 'pe' } },
      opcoes: [
        { t: 'Letra B' },
        { t: 'Letra A', pista: 'Esse ponto marca o Norte, lugar da Cabanagem.' },
        { t: 'Letra C', pista: 'Esse ponto fica no Nordeste. O charque do cartão é do extremo Sul.' },
      ],
      retorno: 'A letra B marca o Rio Grande do Sul, no extremo Sul do Brasil.' },
    retomada: { explicacao: 'A Farroupilha aconteceu onde se criava gado e se produzia charque: o Rio Grande do Sul.',
      pergunta: 'Em qual parte do Brasil fica o Rio Grande do Sul?', opcoes: [{ t: 'No extremo Sul' }, { t: 'No Norte', pista: 'O nome da província já indica a direção.' }] } },

  { id: 'balaiada', periodo: 1, ano: 1838, data: '1838', titulo: 'Balaiada', cena: 'balaiada', peca: null, pecaNome: 'recorte da cena',
    detalhe: { u: 0.31, v: 0.50, nome: 'As pessoas em marcha', texto: 'A colagem destaca trabalhadores. É uma ilustração: compare com o texto para saber quem participou.' },
    oque: 'Em 1838, no Maranhão, começou a Balaiada, com vaqueiros, artesãos, trabalhadores pobres e pessoas que fugiram da escravidão. Durou até 1841. Na Bahia, a Sabinada (1837 a 1838) chegou a tomar Salvador.',
    porque: 'A crise não envolvia apenas grupos ricos. A população pobre também lutou, com motivos próprios.',
    mapa: { destaque: ['ma', 'ba'] },
    pergunta: { tipo: 'Comparação', texto: 'Compare a Balaiada e a Farroupilha. O que os cartões mostram sobre quem se destacou?',
      opcoes: [
        { t: 'Na Balaiada se destacaram grupos pobres; na Farroupilha, a liderança foi principalmente de estancieiros.' },
        { t: 'Nas duas, a liderança foi de grandes criadores de gado do Sul.', pista: 'Releia quem participou da Balaiada e onde ela aconteceu.' },
        { t: 'As duas aconteceram no Maranhão, com os mesmos grupos.', pista: 'Compare os lugares dos dois cartões. Você pode abrir o cartão de 1835 na lista.' },
      ],
      retorno: 'As revoltas aconteceram na mesma época, mas reuniram grupos, lugares e motivos diferentes.' },
    retomada: { explicacao: 'Balaiada: Maranhão e população pobre. Farroupilha: Rio Grande do Sul e liderança de estancieiros.',
      pergunta: 'Quem participou da Balaiada?', opcoes: [{ t: 'Vaqueiros, trabalhadores pobres e pessoas que fugiram da escravidão' }, { t: 'Somente grandes estancieiros', pista: 'Essa era a liderança principal da Farroupilha.' }] } },

  { id: 'maioridade', periodo: 1, ano: 1840, data: '1840', titulo: 'Golpe da Maioridade', cena: 'maioridade', peca: 'trono', pecaNome: 'trono', transicao: true, avancar: 'Abrir o Segundo Reinado',
    detalhe: { u: 0.28, v: 0.45, nome: 'O trono', texto: 'O trono esperava um imperador que, pela Constituição, só governaria aos 18 anos.' },
    oque: 'Em julho de 1840, políticos aprovaram a antecipação da maioridade de D. Pedro II. Ele tinha 14 anos e passou a governar.',
    porque: 'Chama-se Golpe da Maioridade porque adiantou a idade prevista para governar. Seus defensores esperavam que o imperador trouxesse estabilidade. A Farroupilha e a Balaiada ainda continuavam.',
    pergunta: { tipo: 'Causa e consequência', texto: 'O que mudou com o Golpe da Maioridade?',
      opcoes: [
        { t: 'D. Pedro II começou a governar aos 14 anos.' },
        { t: 'Todas as revoltas terminaram no mesmo dia.', pista: 'Observe as faixas na base: algumas continuam.' },
        { t: 'O Brasil trocou a monarquia por uma república.', pista: 'Quem passou a governar tinha o título de imperador.' },
      ],
      retorno: 'A antecipação da maioridade encerrou a Regência. A Farroupilha e a Balaiada ainda estavam em curso.' },
    retomada: { explicacao: 'Antecipar a maioridade é considerar a pessoa adulta antes da idade prevista. Assim, o herdeiro pôde governar.',
      pergunta: 'Quem passou a governar em 1840?', opcoes: [{ t: 'D. Pedro II' }, { t: 'Um novo regente', pista: 'A Regência terminou.' }] } },

  // ---------------- Segundo Reinado ----------------
  { id: 'parlamento', periodo: 2, ano: 1847, data: '1847', titulo: 'Parlamento: quem tem poder?', cena: 'parlamento', peca: 'urna', pecaNome: 'urna',
    detalhe: { u: 0.83, v: 0.44, nome: 'O orador no Parlamento', texto: 'No Parlamento, políticos discutiam leis e disputavam o governo. Poucas pessoas podiam participar das eleições.' },
    oque: 'Em 1847, foi criado o cargo de presidente do Conselho de Ministros. O imperador escolhia quem ocuparia o cargo. Liberais e Conservadores disputavam o governo.',
    porque: 'O arranjo ficou conhecido como parlamentarismo "às avessas": o chefe do ministério dependia primeiro da escolha do imperador, que também podia dissolver a Câmara.',
    pergunta: { tipo: 'Interpretação de imagem', texto: 'A colagem destaca o imperador ao lado de um debate no Parlamento. Que relação o cartão explica entre eles?',
      opcoes: [
        { t: 'O imperador tinha grande força: escolhia o chefe do ministério e podia dissolver a Câmara.' },
        { t: 'O Parlamento escolhia um novo imperador a cada eleição.', pista: 'Na monarquia, o trono passa na família. Quem escolhia o chefe do ministério?' },
        { t: 'O imperador não participava da política.', pista: 'Lembre o Poder Moderador, de 1824, e releia o cartão.' },
      ],
      retorno: 'O Parlamento era um espaço de disputa, mas o imperador interferia no jogo político.' },
    retomada: { explicacao: 'O imperador escolhia quem chefiaria o ministério. Se quisesse, também podia dissolver a Câmara.',
      pergunta: 'Quem escolhia o presidente do Conselho de Ministros?', opcoes: [{ t: 'O imperador' }, { t: 'Todo o povo, em voto direto', pista: 'Releia "O que aconteceu?".' }] } },

  { id: 'trafico', periodo: 2, ano: 1850, data: '1850', titulo: 'Lei Eusébio de Queirós', cena: 'trafico', peca: 'navio', pecaNome: 'navio',
    detalhe: { u: 0.42, v: 0.22, nome: 'O navio no oceano', texto: 'O navio lembra o tráfico atlântico: o transporte forçado de pessoas africanas escravizadas através do oceano.' },
    oque: 'Em setembro de 1850, a Lei Eusébio de Queirós criou medidas para reprimir o tráfico atlântico de africanos escravizados. A pressão da Inglaterra também pesou.',
    porque: 'A lei combateu a entrada de africanos trazidos à força, mas não libertou quem já estava escravizado. No mesmo mês, a Lei de Terras dificultou o acesso à terra para quem não podia comprá-la.',
    resumo: 'Combateu o tráfico atlântico. Não libertou quem já estava escravizado.',
    pergunta: { tipo: 'Causa e consequência', texto: 'O que aconteceu com a escravidão no Brasil depois da lei de 1850?',
      opcoes: [
        { t: 'Ela continuou, mesmo com a repressão ao tráfico atlântico.' },
        { t: 'Ela acabou imediatamente.', pista: 'Releia: a lei libertou quem já estava escravizado?' },
        { t: 'Ela continuou, e a lei passou a incentivar o tráfico atlântico.', pista: 'A lei fez o contrário com o tráfico: criou medidas para reprimi-lo.' },
      ],
      retorno: 'Reprimir o tráfico não era o mesmo que abolir a escravidão. Ela continuou por quase quatro décadas.' },
    retomada: { explicacao: 'O tráfico trazia novas pessoas à força pelo oceano. A escravidão era a situação de quem já era mantido cativo. A lei de 1850 atacou o tráfico.',
      pergunta: 'A lei de 1850 libertou as pessoas já escravizadas?', opcoes: [{ t: 'Não' }, { t: 'Sim', pista: 'Ela tratou do tráfico.' }] } },

  { id: 'cafe', periodo: 2, ano: 1854, data: '1854', titulo: 'Café e ferrovia', cena: 'cafe-ferrovia', peca: 'locomotiva', pecaNome: 'locomotiva',
    detalhe: { u: 0.65, v: 0.62, nome: 'A locomotiva', texto: 'A locomotiva lembra a chegada das ferrovias ao Brasil.' },
    oque: 'No Segundo Reinado, o café se tornou o principal produto de exportação. Em 1854, foi inaugurada a Estrada de Ferro Mauá, a primeira ferrovia do Brasil, no Rio de Janeiro. Depois, outras ferrovias ligaram áreas de café aos portos.',
    porque: 'O café deu riqueza e poder a grandes fazendeiros. Grande parte da produção dependeu do trabalho de pessoas escravizadas. Mais tarde, sobretudo em São Paulo, cresceu também o trabalho de imigrantes.',
    pergunta: { tipo: 'Causa e consequência', texto: 'Por que as ferrovias interessavam à economia do café?',
      opcoes: [
        { t: 'Porque ajudavam a levar a produção até os portos.' },
        { t: 'Porque acabaram com o trabalho escravizado nas fazendas.', pista: 'A ferrovia transporta. O cartão mostra quem trabalhava na produção.' },
        { t: 'Porque substituíram as plantações de café.', pista: 'Veja a colagem: o trem aparece junto das plantações.' },
      ],
      retorno: 'O transporte por trilhos facilitou a saída do café para exportação. O trabalho escravizado continuou.' },
    retomada: { explicacao: 'O café era plantado no interior e precisava chegar aos portos para ser vendido a outros países.',
      pergunta: 'O que a ferrovia fazia com o café?', opcoes: [{ t: 'Transportava' }, { t: 'Plantava', pista: 'Pense na função de um trem.' }] } },

  { id: 'guerra', periodo: 2, ano: 1864, data: '1864', titulo: 'Guerra do Paraguai', cena: 'guerra', peca: null, pecaNome: 'recorte da cena',
    detalhe: { u: 0.14, v: 0.55, nome: 'Os soldados', texto: 'Homens negros lutaram pelo Brasil. Parte das pessoas escravizadas enviadas à guerra recebeu alforria, isto é, a liberdade.' },
    oque: 'De 1864 a 1870, o Paraguai esteve em guerra. A partir de 1865, lutou contra a Tríplice Aliança: Brasil, Argentina e Uruguai. Houve enorme número de mortes, sobretudo entre paraguaios.',
    porque: 'Depois da guerra, o Exército brasileiro saiu mais organizado e fortalecido politicamente. Setores militares passaram a cobrar mais reconhecimento e a atuar mais na política.',
    pergunta: { tipo: 'Comparação', texto: 'Compare o Exército antes e depois da guerra. O que o cartão afirma?',
      opcoes: [
        { t: 'Depois da guerra, o Exército ficou politicamente mais forte.' },
        { t: 'Depois da guerra, o Exército deixou de existir.', pista: 'O cartão fala em um Exército mais organizado.' },
        { t: 'Depois da guerra, os militares se afastaram da política.', pista: 'Releia "Por que isso importa?".' },
      ],
      retorno: 'O fortalecimento político do Exército terá efeitos nos anos seguintes.' },
    retomada: { explicacao: 'A guerra deu mais peso e organização aos militares, que passaram a participar mais dos debates políticos.',
      pergunta: 'Qual instituição saiu politicamente fortalecida?', opcoes: [{ t: 'O Exército' }, { t: 'A Regência', pista: 'A Regência havia terminado em 1840.' }] } },

  { id: 'imprensa', periodo: 2, ano: 1870, data: '1870', titulo: 'Imprensa: república e abolição', cena: 'imprensa', peca: 'prensa', pecaNome: 'prensa e jornais',
    detalhe: { u: 0.74, v: 0.72, nome: 'A prensa e os jornais', texto: 'Jornais imprimiam textos que defendiam ideias e criticavam o governo.' },
    oque: 'Em dezembro de 1870, o Manifesto Republicano saiu no jornal A República, no Rio de Janeiro. A campanha contra a escravidão cresceu depois, em jornais, associações, tribunais e ruas, com nomes como Luiz Gama e José do Patrocínio.',
    porque: 'A imprensa espalhava ideias e pressionava o governo. Pessoas escravizadas resistiam com fugas, revoltas, quilombos e ações na justiça. Republicanismo e abolicionismo eram causas diferentes: nem todo republicano defendia a abolição. Em 1871 e 1885, vieram leis de libertação gradual e limitada.',
    pergunta: { tipo: 'Interpretação de imagem', texto: 'Qual elemento da colagem se liga à circulação de ideias republicanas e abolicionistas?',
      opcoes: [
        { t: 'A prensa e as pilhas de jornais' },
        { t: 'A fachada do prédio ao fundo', pista: 'Procure o que servia para imprimir e distribuir textos.' },
        { t: 'As roupas das pessoas retratadas', pista: 'Procure um objeto que multiplica textos.' },
      ],
      retorno: 'Os jornais ajudaram a divulgar campanhas. A luta contra a escravidão teve muitas formas, inclusive a resistência das pessoas escravizadas.' },
    retomada: { explicacao: 'Uma prensa é uma máquina de imprimir. Com ela, o mesmo texto chegava a muitas pessoas.',
      pergunta: 'O que a prensa produzia?', opcoes: [{ t: 'Jornais e outros impressos' }, { t: 'Trilhos de trem', pista: 'Observe as pilhas de papel ao lado da máquina.' }] } },

  { id: 'aurea', periodo: 2, ano: 1888, data: '1888', titulo: 'Lei Áurea', cena: 'lei-aurea', peca: 'diploma', pecaNome: 'documento', comparar: ['trafico', 'aurea'],
    detalhe: { u: 0.31, v: 0.50, nome: 'A assinatura', texto: 'Quem assinou foi a princesa Isabel, como regente. D. Pedro II estava na Europa. A cena é uma ilustração feita hoje.' },
    oque: 'Em 13 de maio de 1888, depois de aprovada pelo Parlamento, a Lei Áurea foi assinada pela princesa Isabel, que governava como regente.',
    porque: 'A lei aboliu legalmente a escravidão. Não indenizou os antigos senhores e não garantiu terra, trabalho ou escola às pessoas libertas. A abolição veio depois de décadas de resistência e mobilização.',
    resumo: 'Aboliu legalmente a escravidão no Brasil.',
    pergunta: { tipo: 'Comparação', texto: 'Por que a Lei Eusébio de Queirós e a Lei Áurea ocupam cartões diferentes?',
      opcoes: [
        { t: 'A primeira combateu o tráfico atlântico. A segunda aboliu legalmente a escravidão.' },
        { t: 'As duas aboliram a escravidão; a segunda só repetiu a primeira.', pista: 'Aproxime os dois cartões. A lei de 1850 libertou quem já estava escravizado?' },
        { t: 'A primeira aboliu a escravidão. A segunda combateu o tráfico atlântico.', pista: 'As funções estão trocadas. Aproxime os dois cartões e compare os resumos.' },
      ],
      retorno: 'A escravidão continuou no Brasil após a repressão ao tráfico. A abolição legal ocorreu em 1888, depois de décadas de resistência e mobilização.' },
    retomada: { explicacao: '1850: ataque ao tráfico pelo oceano. 1888: fim legal da escravidão.',
      pergunta: 'Qual lei aboliu legalmente a escravidão?', opcoes: [{ t: 'A Lei Áurea, de 1888' }, { t: 'A Lei Eusébio de Queirós, de 1850', pista: 'Essa tratou do tráfico.' }] } },

  { id: 'republica', periodo: 2, ano: 1889, data: '1889', titulo: 'Proclamação da República', cena: 'republica', peca: 'coroa', pecaNome: 'coroa', avancar: 'Ver linha completa',
    detalhe: { u: 0.74, v: 0.58, nome: 'As tropas', texto: 'As tropas lembram a participação de setores militares no golpe. A figura em destaque remete ao marechal Deodoro da Fonseca.' },
    oque: 'Em 15 de novembro de 1889, um golpe com participação de setores militares, liderado pelo marechal Deodoro da Fonseca, derrubou a monarquia e proclamou a República. A família imperial foi para o exílio.',
    porque: 'O fim do Império reuniu várias tensões: o avanço do republicanismo, atritos do governo com militares e com a Igreja e a perda de apoio de parte dos proprietários depois da abolição.',
    pergunta: { tipo: 'Causa e consequência', texto: 'Que conexão existe entre a Guerra do Paraguai e o fim do Império?',
      opcoes: [
        { t: 'A guerra fortaleceu politicamente o Exército, e setores militares participaram do golpe de 1889.' },
        { t: 'A guerra durou até 1889 e terminou junto com o Império.', pista: 'Veja o começo e o fim da faixa da guerra.' },
        { t: 'Não há conexão: o Império acabou apenas porque o imperador quis.', pista: 'Lembre o cartão de 1864. O que mudou no Exército?' },
      ],
      retorno: 'A atuação militar se somou ao avanço do republicanismo e a outras tensões do regime.' },
    retomada: { explicacao: 'Primeiro, a guerra deu força política ao Exército. Anos depois, setores desse Exército agiram para derrubar a monarquia.',
      pergunta: 'Quem participou do golpe de 1889?', opcoes: [{ t: 'Setores do Exército' }, { t: 'Os regentes de 1831', pista: 'A Regência terminou em 1840.' }] } },
];

// Revoltas e guerras: faixas com início e fim. "cartao" = a faixa aparece quando esse cartão é liberado.
export const FAIXAS = [
  { nome: 'Cisplatina 1825 a 1828', de: 1825, ate: 1828, cartao: 'abdicacao', fila: 0, cor: '#7b4b2a' },
  { nome: 'Cabanagem 1835 a 1840', de: 1835, ate: 1840, cartao: 'cabanagem', fila: 0, cor: '#a1342a' },
  { nome: 'Farroupilha 1835 a 1845', de: 1835, ate: 1845, cartao: 'farroupilha', fila: 1, cor: '#b3261e' },
  { nome: 'Sabinada 1837 a 1838', de: 1837, ate: 1838, cartao: 'balaiada', fila: 2, cor: '#8a2f52' },
  { nome: 'Balaiada 1838 a 1841', de: 1838, ate: 1841, cartao: 'balaiada', fila: 3, cor: '#c2551b' },
  { nome: 'Guerra do Paraguai 1864 a 1870', de: 1864, ate: 1870, cartao: 'guerra', fila: 0, cor: '#2e4a62' },
];

// Conexões mostradas na vista completa.
export const CONEXOES = [
  { de: 'constituicao', para: 'equador', texto: 'A centralização do poder encontrou resistência.' },
  { de: 'constituicao', para: 'parlamento', texto: 'O poder do imperador continuou a pesar na política.' },
  { de: 'abdicacao', para: 'maioridade', texto: 'Da menoridade ao governo de D. Pedro II.' },
  { de: 'ato', para: 'farroupilha', texto: 'Autonomia das províncias e poder central estavam em disputa.' },
  { de: 'trafico', para: 'aurea', texto: 'Da repressão ao tráfico à abolição legal: 38 anos.' },
  { de: 'imprensa', para: 'aurea', texto: 'A mobilização pressionou pela abolição.' },
  { de: 'guerra', para: 'republica', texto: 'O Exército ganhou força política.' },
  { de: 'imprensa', para: 'republica', texto: 'O republicanismo avançou.' },
];

// Mapa esquemático: contorno ATUAL do Brasil muito simplificado [longitude, latitude].
export const CONTORNO_BRASIL = [[-51.5, 4.3], [-50, 1.7], [-48.4, -1], [-44.4, -2.4], [-41.5, -2.9], [-38.5, -3.7], [-35.3, -5.2], [-34.8, -7.2], [-35.3, -9.3], [-37, -11], [-38.5, -13], [-39, -15], [-39.7, -18.2], [-40.3, -20.4], [-42, -22.9], [-44.7, -23.3], [-48, -25.4], [-48.6, -27.8], [-50, -29.6], [-52.2, -32.2], [-53.4, -33.7], [-57.6, -30.2], [-55.9, -28.2], [-53.8, -27.2], [-54.6, -25.6], [-54.3, -24.1], [-55.8, -22.3], [-57.9, -22.1], [-57.6, -18.2], [-60.1, -16.3], [-60.4, -13.7], [-65.3, -10.9], [-68.8, -11], [-70.6, -11], [-72.3, -9.9], [-73.8, -7.3], [-72.9, -5.2], [-69.9, -4.3], [-69.4, -1.1], [-69.9, 1.7], [-66.9, 1.9], [-63.9, 2.2], [-64.7, 4.2], [-60.7, 5.2], [-59.9, 3.9], [-58.8, 1.4], [-56, 1.9], [-54.2, 2.2], [-52.9, 2.2]];
export const LUGARES = {
  pa: { nome: 'Grão-Pará', lon: -48.9, lat: -2.2 },
  ma: { nome: 'Maranhão', lon: -44.5, lat: -4.6 },
  pe: { nome: 'Pernambuco', lon: -36.2, lat: -8.4 },
  ba: { nome: 'Salvador', lon: -38.9, lat: -12.7 },
  rs: { nome: 'Rio Grande do Sul', lon: -53, lat: -30.2 },
};

export const AVISOS = {
  colagens: 'As colagens são ilustrações feitas hoje. Não são retratos nem documentos de época.',
  escala: 'O espaço entre os cartões não é proporcional ao número de anos.',
  mapa: 'Mapa esquemático, sobre o contorno atual do Brasil. As divisas da época eram diferentes.',
};
export const CREDITOS = 'Colagens ilustrativas fornecidas pelo professor. Biblioteca three.js 0.160.0 (licença MIT). Sem cadastro. O progresso fica só neste aparelho.';
