// Percorre a atividade inteira pelos botões. APAGA o progresso guardado neste navegador.
// Abra index.html (vista 3D) ou index.html?simular=1 (ensaio da RA) pelo servidor local,
// abra o console (F12), cole este arquivo inteiro, aperte Enter e recarregue a página ao terminar.
await (async () => {
  const $ = id => document.getElementById(id), L = window.linha, r = [];
  const conferir = (nome, ok, detalhe = '') => r.push((ok ? 'certo : ' : 'FALHA : ') + nome + (detalhe ? ' (' + detalhe + ')' : ''));
  const espera = (ms = 60) => new Promise(ok => setTimeout(ok, ms));
  const ate = async (f, ms = 25000) => { const fim = Date.now() + ms; while (!f() && Date.now() < fim) await espera(250); return f(); };
  const visivel = el => el && !el.closest('[hidden]') && el.getClientRects().length > 0;
  const clicar = async texto => { const b = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === texto && visivel(b) && !b.disabled); if (!b) return false; b.click(); await espera(); return true; };
  const { CARTOES, PERIODOS } = await import(new URL('js/conteudo.js', location.href).href);
  const SIM = new URLSearchParams(location.search).has('simular');
  const copia = () => JSON.stringify(L.progresso);

  // zera
  $('btConfirmaReinicio').click(); await espera(200);
  document.querySelector(`input[value=${SIM ? 'chao' : 'carteira'}]`).checked = true;
  if (SIM) {
    $('btRA').click(); await ate(() => L.ancora.fase === 'previa');
    conferir('Ensaio: aparece a prévia transparente com seta antes de fixar', L.ancora.fase === 'previa' && L.maquete.previa.visible && !L.maquete.conteudo.visible && visivel($('btFixar')));
    conferir('Ensaio: base do chão com 1,80 m', $('valorTamanho').textContent === '1,80 m');
    $('btFixar').click(); await ate(() => L.ancora.fase === 'fixada');
    const p0 = L.ancora.posicao.join(), g0 = L.maquete.grupo.matrixWorld.elements.join();
    const cam0 = L.camera.position.clone(); L.camera.position.x += 0.9; L.camera.position.z -= 0.4; await espera(3500);
    conferir('Ensaio: depois de fixada, a linha não se move quando a câmera muda de ângulo', L.ancora.posicao.join() === p0 && L.maquete.grupo.matrixWorld.elements.join() === g0);
    L.camera.position.copy(cam0);
  } else {
    $('btTela').click(); await espera(300);
  }
  conferir('Começa na abertura do Primeiro Reinado', L.passo === 'abertura' && $('tituloFolha').textContent === 'Primeiro Reinado');

  let tituloAdiantado = '', avancoAntes = false, errosPreservam = true, pistas = true, retomadas = 0, aberturas = 1, ordem = true, ajustesOk = true, perdaOk = true, faixas1840 = null, inspecaoOk = true, pistaOk = true;
  await clicar(PERIODOS[0].comecar);
  for (let i = 0; i < CARTOES.length; i++) {
    const c = CARTOES[i];
    if (L.passo === 'abertura') { aberturas++; if (!(await clicar(PERIODOS[c.periodo].comecar))) ordem = false; }
    if (L.foco !== c.id || L.passo !== 'observar') ordem = false;
    // abas futuras sem título
    $('btCartoes').click(); await espera();
    const lista = $('listaCartoes').textContent;
    for (const f of CARTOES.slice(i + 1)) if (lista.includes(f.titulo)) tituloAdiantado = f.titulo;
    if ([...$('listaCartoes').querySelectorAll('button')].filter(b => b.textContent === 'Aba fechada').length !== CARTOES.length - i - 1) ordem = false;
    $('btCartoes').click(); await espera();

    if (i === 1 || i === 11) { // inspecionar peça: giro e tamanho afetam só a peça
      const antes = [L.ancora.giro, L.ancora.fator, copia()].join('|');
      await clicar('Inspecionar peça'); $('pecaMais').click(); $('pecaDir').click(); $('btMais').click(); $('btGiraDir').click();
      const mudou = L.peca.fator > 1.2 && L.peca.giro === 30;
      $('pecaFechar').click(); await espera();
      if (!mudou || [L.ancora.giro, L.ancora.fator, copia()].join('|') !== antes || L.foco !== c.id) inspecaoOk = false;
    }
    await clicar('Ler o cartão');
    if (!$('corpo').textContent.includes('O que aconteceu?') || !$('corpo').textContent.includes('Por que isso importa?')) ordem = false;
    await clicar('Responder');
    if (i === 1) {
      await clicar('Ver pista');
      const recolheu = !visivel($('folha')) && visivel($('balao')) && $('balaoTitulo').textContent.startsWith('Pista');
      $('btReabrir').click(); await espera();
      if (!recolheu || !visivel($('folha')) || L.passo !== 'responder') pistaOk = false;
    }
    const opcao = k => $('corpo').querySelector(`.opcoes button[data-opcao="${k}"]`);
    for (let k = 0; k < i % 3; k++) {
      const antes = L.progresso.concluidos.join() + '/' + L.progresso.liberados;
      opcao(k + 1).click(); await espera();
      if (L.progresso.concluidos.join() + '/' + L.progresso.liberados !== antes || $('btAvancar')) errosPreservam = false;
      if (!$('corpo').querySelector('.aviso-erro')?.textContent.includes(c.pergunta.opcoes[k + 1].pista)) pistas = false;
    }
    if (i % 3 === 2) {
      if ($('corpo').querySelector('.guiada')?.textContent === c.retomada.explicacao && $('corpo').querySelectorAll('.opcoes button').length === 2) retomadas++;
    }
    if (i === 5 || i === 12) { // ajustes no meio de uma pergunta
      const antes = copia(), tam = $('valorTamanho').textContent;
      $('btAjustar').click(); $('btMais').click(); $('btGiraEsq').click(); $('btGiraEsq').click(); await espera();
      const mudou = $('valorTamanho').textContent !== tam && L.ancora.giro === 30;
      $('btRestaurar').click(); await espera();
      if (!mudou || L.ancora.giro !== 0 || $('valorTamanho').textContent !== tam || copia() !== antes || L.foco !== c.id) ajustesOk = false;
      document.querySelector('#painelAjustar .fechar-painel').click();
    }
    if (SIM && i === 6) {
      const antes = copia(), pos = L.ancora.posicao.join();
      window.sim.perder(true); await ate(() => L.ancora.fase === 'perdida');
      const avisou = $('instrucao').textContent === 'Aponte novamente para a superfície';
      window.sim.perder(false); await ate(() => L.ancora.fase === 'fixada');
      if (!avisou || copia() !== antes || L.ancora.posicao.join() !== pos || L.foco !== c.id) perdaOk = false;
      $('btReposicionar').click(); await ate(() => L.ancora.fase === 'previa');
      if (copia() !== antes) perdaOk = false;
      $('btFixar').click(); await ate(() => L.ancora.fase === 'fixada');
      if (copia() !== antes) perdaOk = false;
    }
    if ($('btAvancar')) avancoAntes = true;
    opcao(0).click(); await espera(120);
    if (L.passo !== 'retorno' || !$('corpo').textContent.includes(c.pergunta.retorno) || !$('btAvancar')) ordem = false;
    const rotulo = $('btAvancar')?.textContent;
    if (rotulo !== (c.avancar || 'Revelar próximo acontecimento')) ordem = false;
    $('btAvancar')?.click(); await espera(150);
    if (c.id === 'maioridade') { // a linha chegou a 1840
      L.adiantar(8); await espera(1500); L.adiantar(1);
      const q = n => L.maquete.faixas.find(f => f.f.nome.startsWith(n));
      faixas1840 = [q('Balaiada'), q('Farroupilha')].map(f => ({ visivel: f.barra.visible, comeco: f.x0, fim: f.fimAtual, previsto: f.x1 }));
    }
  }
  conferir('O percurso segue de 1822 a 1889, com ler, responder, retorno e avanço', ordem);
  conferir('Os três períodos têm abertura', aberturas === 3, aberturas + ' aberturas');
  conferir('Abas fechadas não mostram títulos futuros', !tituloAdiantado, tituloAdiantado);
  conferir('O botão de avançar só aparece depois do acerto', !avancoAntes);
  conferir('Erro não altera o progresso', errosPreservam);
  conferir('Cada erro mostra a pista da alternativa escolhida', pistas);
  conferir('Dois erros abrem explicação guiada e pergunta curta', retomadas === 5, retomadas + ' de 5');
  conferir('"Ver pista" recolhe o painel e permite voltar à pergunta', pistaOk);
  conferir('Tamanho, giro e restaurar não mexem no progresso nem no cartão ativo', ajustesOk);
  conferir('Na inspeção, os botões mudam só a peça', inspecaoOk);
  if (SIM) conferir('Ensaio: perda de rastreamento e reposicionamento preservam respostas', perdaOk);
  conferir('Em 1840, Balaiada e Farroupilha atravessam para o trecho verde', !!faixas1840 && faixas1840.every(f => f.visivel && f.comeco < 0.065 && f.fim > 0.065 && Math.abs(f.fim - f.previsto) < 1e-3), faixas1840 && faixas1840.map(f => f.fim?.toFixed(3)).join(' e '));
  conferir('A pergunta de 1889 libera a linha completa', L.passo === 'completa' && L.progresso.completa && L.progresso.concluidos.length === 16);
  conferir('A revisão traz os 16 cartões e as conexões', $('corpo').querySelectorAll('details').length === 16 && $('corpo').querySelectorAll('.conexoes li').length === 8);
  // revisitar
  $('btCartoes').click(); await espera(); await clicar('1824 · Constituição (concluído)');
  conferir('Dá para revisitar um cartão concluído', L.foco === 'constituicao' && L.passo === 'ler' && L.progresso.concluidos.length === 16);
  conferir('O progresso fica guardado no aparelho', JSON.parse(localStorage.getItem('ra-brasil-imperial-v1')).concluidos.length === 16);
  $('btPedirReinicio').click(); await espera();
  const pediu = visivel($('confirmar')); $('btCancelaReinicio').click(); await espera();
  const manteve = L.progresso.concluidos.length === 16;
  $('btPedirReinicio').click(); $('btConfirmaReinicio').click(); await espera(200);
  conferir('Reiniciar pede confirmação; cancelar mantém e confirmar apaga', pediu && manteve && L.progresso.concluidos.length === 0 && L.passo === 'abertura');
  window.resultadoDoTeste = r;
  return r.join('\n');
})();
