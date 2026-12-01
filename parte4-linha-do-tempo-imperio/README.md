# Parte 4: Brasil Imperial, linha do tempo em Realidade Aumentada (8º ano)

Uma linha do tempo de papel que se desenrola sobre a carteira ou o chão. São 16 acontecimentos, de 1822 a 1889. Cada um só abre o seguinte depois da resposta certa.

**Antes de usar com a turma:** leia `roteiro-para-conferir.md`. O roteiro e as referências do capítulo não foram enviados, e parte do texto ainda não foi conferida.

## 1. Em que celular funciona

| Aparelho | O que acontece |
|---|---|
| Android com serviços de RA do Google, no Chrome | **Iniciar em RA**: a linha é colocada na carteira ou no chão, sem imprimir nada. *Ainda não testado em aparelho real* |
| iPhone, ou Android sem suporte | A mesma atividade em **3D na tela**, com o mesmo percurso. O Safari do iPhone não oferece a RA de navegador usada aqui |
| Computador ou projetor | 3D na tela |

Em iPhone, a linha **não** se materializa na sala. Para uma aula com muitos iPhones, é preciso outro caminho (cartão impresso ou aplicativo).

## 2. Abrir no computador
Dê dois cliques em `ABRIR NO COMPUTADOR.bat` (precisa do Node e de internet). Abre em `http://localhost:8130/`.

Para **ensaiar o fluxo da RA sem câmera**, abra `http://localhost:8130/?simular=1`: um chão virtual faz o papel da superfície. Não é Realidade Aumentada.

## 3. Abrir no celular
É preciso um endereço **https**. Depois de publicar a pasta no GitHub Pages (commit e push na `main`), o endereço deve ser:

`https://esgeo2026.github.io/Realidade-Aumentada-teste/parte4-linha-do-tempo-imperio/`

Ele só existe depois da publicação. Abra no Chrome, fora do WhatsApp e do Instagram.

## 4. Colocar na sala (Android)
1. Escolha **Carteira** (cerca de 60 cm) ou **Chão da sala** (cerca de 1,8 m).
2. Toque em **Iniciar em RA** e permita a câmera.
3. Aponte para o chão ou para a carteira e mova o celular devagar.
4. Aparece uma base transparente com uma seta: é para onde a linha cresce. Mova o celular para ajustar o lugar. Em **Ajustar**, mude tamanho e giro.
5. Toque em **Fixar aqui**. A linha fica presa e você pode andar em volta.

Superfície muito lisa ou com pouca luz atrapalha. Se aparecer **Aponte novamente para a superfície**, volte a câmera para o lugar: as respostas continuam salvas.

## 5. Como se joga
**Observar** (toque no detalhe marcado) → **Ler ou ouvir** → **Responder** → **Retorno** → **Revelar próximo acontecimento**.

- Erro: pista ligada à alternativa escolhida e nova tentativa.
- Dois erros: explicação guiada e pergunta mais curta.
- **Ver pista** recolhe o painel para olhar a colagem e o cartão.
- 1831 e 1840: a resposta abre o período seguinte. 1889: libera a linha completa e a revisão.
- **Ver a linha** esconde o painel de texto.
- **Cartões** mostra os concluídos; os futuros aparecem como "Aba fechada". Também dá para tocar nos marcadores da base.

### Painel "Ajustar"
| Controle | Efeito |
|---|---|
| − e + | Tamanho da linha inteira, de 50% a 200%, com a medida na tela |
| ↶ e ↷ | Giro de 15° em torno do centro; a ordem das datas não muda |
| Reposicionar | Volta à prévia, sem apagar respostas (só na câmera) |
| Restaurar tamanho e giro | Volta ao inicial |
| Voltar ao acontecimento | Mostra a direção do cartão ativo; no 3D, leva a visão até ele |
| Reiniciar atividade | Pede confirmação e apaga o progresso deste aparelho |

Em **Inspecionar peça**, tamanho e giro valem só para a peça.

**Tempo:** são 16 perguntas. Reserve pelo menos duas aulas, ou combine parar em 1840. O progresso fica salvo **naquele aparelho e navegador**.

## 6. Testes feitos (01/12/2026)

| Nível | Resultado |
|---|---|
| Regras, por cálculo (`testar-regras.mjs`) | 23 de 23: ordem dos desbloqueios, erros, retomada, progresso guardado ou corrompido, fixar, giro, tamanho, perda de rastreamento |
| Percurso completo pelos botões, 3D, tela 375 x 812 (`testar-no-navegador.js`) | 17 de 17 |
| Percurso completo no **ensaio** da RA, opção "Chão da sala" | 21 de 21: prévia, fixar, linha parada com a câmera mudando, perda de rastreamento simulada e reposicionamento |
| Aparência | Conferida por imagens em tela de celular e em 1366 x 768 |

O primeiro teste encontrou um defeito (o giro da peça pelo painel era invertido), que foi corrigido antes dos resultados acima.

**Ainda não testado:**
- **a RA em celular real.** O computador não executa essa parte: câmera, detecção da superfície, âncora, estabilidade ao andar e controles sobre a câmera;
- o percurso em uma carteira e no chão de verdade;
- "Chão da sala" em uma sala real (o ensaio só usa um chão virtual);
- fluidez, aquecimento, voz do botão **Ouvir** no celular e leitor de tela;
- o uso com alunos.

Use `ficha-de-teste-em-campo.md`.

## 7. Arquivos
| Arquivo | Para que serve |
|---|---|
| `js/conteudo.js` | Todo o texto, as perguntas e as faixas. É o arquivo do professor |
| `js/estado.js`, `js/ancora.js` | Regras do progresso e da posição |
| `js/maquete.js`, `js/app.js` | Linha em 3D, telas e RA |
| `img/` | 19 cenas e 13 peças recortadas das quatro pranchas |
| `ferramentas/` | Recorte das pranchas, roteiro, testes e servidor local |

O progresso é guardado só no aparelho, sem cadastro. O programa não grava nem envia a imagem da câmera. A biblioteca three.js 0.160.0 (licença MIT) vem de `cdn.jsdelivr.net`, então **é preciso internet**. A hospedagem e esse serviço recebem os acessos comuns de um site.

O vídeo do canal Toda Matéria serviu apenas de referência de estilo; nada dele foi copiado. Antes de vender o material, confirme a origem e a licença das pranchas.
