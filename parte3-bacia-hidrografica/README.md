# Parte 3: Bacia hidrográfica em Realidade Aumentada (6º ano)

Maquete 3D de uma bacia hidrográfica fictícia. O aluno gira o relevo, toca nos nomes, segue uma gota até o exutório, simula a chuva e compara o nível do rio na maquete e no corte transversal.

**Simulação qualitativa.** Não calcula vazão nem volume. O relevo é exagerado e o tempo é acelerado.

## 1. Testar no computador

1. Dê dois cliques em `ABRIR NO COMPUTADOR.bat` (precisa do Node, e de internet para as bibliotecas).
2. O navegador abre em `http://localhost:8123/`. Para parar, feche a janela preta.

Dois cliques no `index.html` não funcionam: o navegador bloqueia o modelo 3D. O endereço `localhost` vale só neste computador.

## 2. Abrir no celular

O celular só libera a câmera em endereço **https**. Por isso a pasta precisa ser publicada.

**GitHub Pages (o mesmo das partes 1 e 2).** Depois de enviar a pasta `parte3-bacia-hidrografica` ao repositório (commit e push), o endereço será:

`https://esgeo2026.github.io/Realidade-Aumentada-teste/parte3-bacia-hidrografica/`

Esse endereço só existe depois do envio. Aguarde alguns minutos e confira antes da aula. Depois, gere um QR code do link.

Abra no **Chrome** (Android) ou no **Safari** (iPhone), fora do WhatsApp e do Instagram.

## 3. Três formas de usar

| Forma | Aparelho | Precisa imprimir? | Chuva, botões e nomes |
|---|---|---|---|
| Maquete 3D na tela | qualquer celular ou computador | não | funcionam |
| **Ver na carteira** (o botão só aparece onde há suporte) | Android com serviços de RA do Google, no Chrome | não | previsto para funcionar |
| **Usar cartão impresso** | Android ou iPhone com câmera | sim | funcionam |

### Ver na carteira (Android)
1. Toque em **Ver na carteira** e permita a câmera.
2. Aponte para a carteira e mova o celular devagar até aparecer o anel amarelo.
3. Toque na tela. A saída do rio fica virada para você. A maquete tem cerca de 40 cm.
4. Use **Girar**, **Menor**, **Maior** e **Mudar de lugar**. Ande em volta para ver o relevo.

Mesa lisa e sem textura atrapalha. Uma folha escrita ou um estojo sobre a mesa ajuda.

### Usar cartão impresso (principalmente iPhone)
1. Abra `cartao/imprimir.html` e imprima em A4, em cores, papel fosco, escala 100%.
2. Coloque o cartão na carteira, com o texto de baixo perto do aluno.
3. Toque em **Usar cartão impresso**, permita a câmera e aponte para o cartão inteiro.
4. Para ver outros ângulos, mova o celular em volta, sem perder o cartão de vista. Se sumir, afaste um pouco.

## 4. Botões

| Botão | O que faz |
|---|---|
| Ver divisor | Destaca a linha amarela e mostra a água indo para dentro e para fora |
| Seguir a água | Gota da encosta até o exutório; depois, gota do lado de fora, no sentido oposto |
| Simular chuva | Sem chuva, chuva leve, chuva forte e Pausar |
| Ver corte | Corte transversal com as três alturas, sincronizado com a maquete |
| Reiniciar | Volta ao nível normal, solo seco, nomes visíveis e visão inicial |
| Vista superior / Perspectiva | Troca o ponto de vista na tela (na câmera, o aluno move o celular) |
| Esconder nomes | Para o aluno identificar as partes sozinho |
| Desafio | Localizar o divisor, localizar o exutório e responder sobre o atraso do rio |

**Roteiro para a chuva forte:** deixe uns 30 segundos e toque em **Sem chuva**. O rio ainda sobe por alguns segundos antes de baixar. Volta quase ao normal em cerca de 1 minuto.

## 5. O que há na pasta

| Arquivo | Para que serve |
|---|---|
| `modelo/bacia.glb` | Maquete 3D, com cada elemento em uma peça separada |
| `index.html`, `css/`, `js/` | A atividade. Os textos ficam em `js/conteudo.js` |
| `cartao/` | Cartão para imprimir e o arquivo de reconhecimento `cartao.mind` |
| `guia-do-professor.md`, `folha-do-aluno.md`, `ficha-de-teste-em-campo.md` | Material de aula e de teste |
| `ferramentas/` | Gerador do modelo, testes, servidor local e desenho do cartão |

### Sobre o GLB
- Peças: terreno, corte do solo, duas superfícies de água, divisor, três tipos de vegetação, cultivo, solo exposto, estrada, casas, nascentes, setas, nuvens, chuva e pontos dos rótulos.
- Água: duas peças com as formas `elevado` e `extravasado` (a forma de partida é a normal). A transição é contínua.
- Há uma animação de demonstração, `Chuva_e_cheia` (40 s), para outros visualizadores de GLB.
- Gota guiada, partículas de escoamento e infiltração, textos dos nomes e corte transversal são feitos pelo programa. Eles não aparecem em um visualizador de GLB comum.

Para mudar o relevo, edite `ferramentas/terreno.js` e rode:

```
node ferramentas/testar-relevo.js
node ferramentas/gerar-bacia.js
```

## 6. Testes feitos (01/12/2026)

| Nível | Resultado |
|---|---|
| Relevo, por cálculo | 580 de 581 gotas de dentro chegam a um canal (uma para em um ponto plano); 208 de 208 de fora saem sem cruzar a crista; nenhum trecho de rio sobe |
| Simulação, por cálculo (`testar-simulacao.mjs`) | 10 de 10: afluentes sobem antes; rio continua subindo depois que a chuva para ou diminui; chuva leve não transborda; chuva forte e curta não extravasa |
| Navegador do computador, tela 375 x 812 (`testar-no-navegador.js`) | 16 de 16: inclui corte igual à maquete (diferença de até 0,01 mm no ponto medido), Reiniciar, percurso das gotas e desafio |
| Tela larga (1366 x 768) | Layout conferido por imagem |
| Cartão, com câmera simulada | Cartão reconhecido, maquete presa a ele; Sair da câmera volta à tela 3D |
| Erros de câmera simulados | Três mensagens em português; a maquete 3D continua |

**Ainda não testado:**
- nenhum celular real (Android ou iPhone);
- o modo **Ver na carteira**, que o computador não consegue executar;
- cartão impresso de verdade, com a luz da sala;
- fluidez no celular. O navegador de testes limita a animação; cada desenho da maquete levou cerca de 6 ms no computador, o que não garante o mesmo no celular;
- o GLB em um validador oficial ou em outro visualizador (foi aberto com o carregador do three.js);
- o uso com alunos.

Use `ficha-de-teste-em-campo.md` antes da primeira aula.

## 7. Limites da simulação
- A mata ciliar e o solo exposto são explicados, mas a simulação **não calcula** o efeito local de cada um.
- Os tempos mostram a ordem dos acontecimentos (chuva, encostas, afluentes, rio principal). Não representam horas ou dias reais.
- A água do subsolo não é simulada. O rio mantém o nível normal sem chuva.

## 8. Créditos, licenças e privacidade
- Maquete, cartão e textos: feitos para esta atividade, com Claude. A maquete é gerada por código; não usa modelos de terceiros.
- A imagem enviada como referência não está incluída na atividade.
- three.js 0.160.0 e MindAR 1.2.5, licença MIT, carregadas de `cdn.jsdelivr.net` com versão fixa. **É preciso ter internet.** Para uso sem internet ou venda, falta guardar as bibliotecas e suas licenças em uma pasta `libs/`.
- Sem cadastro, rastreador ou propaganda. A imagem da câmera não é gravada nem enviada pelo programa. O serviço de hospedagem e o das bibliotecas recebem os acessos comuns de um site.
