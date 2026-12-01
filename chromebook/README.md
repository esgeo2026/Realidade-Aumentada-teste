# Versão para Chromebook

Página única para os alunos: `https://esgeo2026.github.io/Realidade-Aumentada-teste/chromebook/` (só existe depois da publicação).

## Como funciona
- As atividades são as mesmas. O modo Chromebook liga sozinho quando o navegador se identifica como Chromebook. A página acima também o liga em outro computador, com `?chromebook=1` no endereço.
- Vale para a Bacia (6º), a Urbanização (7º) e o Brasil Imperial (8º). Tipos de mar (6º) não mudou: use **Usar sem câmera**.
- Esconde o botão de Realidade Aumentada do celular, começa pela vista 3D e acrescenta **Teclado e mouse** e **Tela cheia**.
- Na Bacia, o botão **Usar cartão impresso** continua disponível; com webcam, não foi testado.

## Antes da aula
- Teste em um Chromebook do colégio.
- A rede precisa liberar `esgeo2026.github.io` e `cdn.jsdelivr.net`.
- Em modo visitante, o progresso se perde ao sair. Em perfil compartilhado, o próximo aluno vê o progresso anterior: use **Apagar o progresso neste aparelho** na página dos Chromebooks.

## O que ainda depende de internet
A versão não é offline. A biblioteca three.js continua vindo de `cdn.jsdelivr.net`. Para guardá-la no próprio site, é preciso baixar os arquivos e a licença para uma pasta `libs/`.

## Testado
No navegador de um computador, em 1366 x 650: teclado, ajuda, botões sem sobreposição nas três atividades e o percurso completo do Brasil Imperial no modo Chromebook (17 de 17). **Não foi testado em um Chromebook real**, nem a tela cheia, a roda do mouse ou o toque.

O arquivo `js/chromebook.js` é igual nas partes 3, 4 e 5. Se mudar um, copie para os outros dois.
