# Parte 5: Urbanização brasileira — uma cidade em transformação (7º ano)

WebAR para celular, em estilo de arte urbana. Uma maquete contínua cresce em oito cenas, do campo com um pequeno núcleo ao conselho da cidade. Termina com o esquema, o diagnóstico de um lugar conhecido e o plano do grupo.

**Antes de usar:** veja "Divergências no material da turma" em `gabarito-comentado.md`. Os slides do capítulo 22 têm pontos a corrigir.

## 1. Em que aparelho funciona
| Aparelho | O que acontece |
|---|---|
| Android compatível com a RA do Google, no Chrome | **Iniciar em RA**: maquete na carteira (cerca de 60 cm) ou no chão (cerca de 1,8 m). *Ainda não testado em aparelho real* |
| iPhone, Android sem suporte, computador | **Explorar sem câmera**: 3D com as mesmas evidências, perguntas e decisões |

No iPhone, a maquete não é colocada na sala.

## 2. Abrir
- **No computador:** dois cliques em `ABRIR NO COMPUTADOR.bat` (precisa do Node e de internet). Abre `http://localhost:8135/`. Com `?simular=1`, há um ensaio da RA sobre um chão virtual, sem câmera.
- **No celular:** precisa de endereço https. Depois de publicado no GitHub Pages: `https://esgeo2026.github.io/Realidade-Aumentada-teste/parte5-urbanizacao-brasileira/`. Abra no Chrome ou no Safari, fora do WhatsApp.

## 3. Na RA (Android)
Escolha o tamanho, toque em **Iniciar em RA**, aponte para a superfície, escolha o lugar pela prévia, ajuste com girar e tamanho e toque em **Fixar aqui**. Se o rastreamento cair, aponte novamente: o progresso é mantido.

## 4. Comandos sempre na tela
| Comando | Efeito |
|---|---|
| Girar (dois sentidos) | 15° por toque |
| Diminuir e Aumentar | De 50% a 200% do tamanho escolhido. No 3D, também dá para usar dois dedos |
| Reposicionar | Volta à prévia (só na câmera) |
| Voltar à cena | Restaura giro e tamanho, reabre a cena e, na câmera, indica a direção |
| Pausar e Repetir | Para ou recomeça as animações |
| Evolução | Percorre a expansão por etapas, com uma cor de spray para cada uma |
| Cenas | Rever as concluídas; as futuras ficam fechadas |
| Mais | Fontes e dados, sair da câmera, reiniciar com confirmação |

Cada cena segue **observar → manipular → responder → receber retorno → avançar**. Nenhuma ação exige arrastar. No croqui, há selos por toque e a opção de desenhar no papel.

O progresso, as respostas, o plano e o croqui ficam **neste aparelho e navegador**, sem cadastro. A imagem da câmera não é gravada nem enviada pelo programa.

## 5. Testes (01/12/2026)
| Nível | Resultado |
|---|---|
| Regras, por cálculo (`testar-regras.mjs`) | 32 de 32 |
| Percurso completo pelos botões, sem câmera, tela 375 x 812 (`testar-no-navegador.js`) | 27 de 27 |
| Percurso completo no **ensaio** da RA, "Chão da sala" | 31 de 31, com fixação, maquete parada com a câmera mudando, perda de rastreamento simulada e reposicionamento |
| Aparência | Conferida por imagens, quase sempre em tela de celular |

Os dois percursos foram repetidos depois da última mudança no programa. Rode os testes de novo após qualquer alteração.

**Ainda não testado:**
- **a RA em celular real** (câmera, superfície, âncora, estabilidade, controles sobre a câmera);
- carteira e chão de verdade, e a legibilidade na tela de um celular real;
- fluidez e aquecimento;
- voz do botão Ouvir, impressão do plano e leitor de tela na parte 3D;
- a duração da aula com alunos.

## 6. Limites
- A maquete, os bairros, as famílias, a empresa, os custos e os créditos são **fictícios**.
- As etapas da expansão **não são anos**.
- O mapa das regiões é **esquemático**; as curvas usam valores **aproximados**, lidos no gráfico do capítulo. Para um mapa fiel, falta usar a malha oficial do IBGE.
- Os efeitos das ações são qualitativos: não há cálculo de cobertura, custo ou população atendida.
- É preciso internet: three.js 0.160.0 (licença MIT) vem de `cdn.jsdelivr.net`.
- Não há fotos nem figuras do livro: tudo é desenhado por código. O texto resume o capítulo com outras palavras.

## 7. Arquivos
`js/conteudo.js` (textos, dados e gabaritos), `js/estado.js` (regras), `js/maquete.js` e `js/arte.js` (3D e desenhos), `js/app.js` (telas e RA), `guia-de-aula.md`, `gabarito-comentado.md`, `ficha-de-teste-em-campo.md`, `ferramentas/`.
