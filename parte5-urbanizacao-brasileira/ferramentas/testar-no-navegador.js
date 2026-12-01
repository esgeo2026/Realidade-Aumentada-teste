// Percorre a atividade inteira pelos botões. APAGA o progresso guardado neste navegador.
// Abra index.html (sem câmera) ou index.html?simular=1 (ensaio da RA) pelo servidor local,
// abra o console (F12), cole este arquivo inteiro e aperte Enter. Recarregue ao terminar.
await (async () => {
  const $ = id => document.getElementById(id), C = window.cidade, r = [];
  const conferir = (nome, ok, det = '') => r.push((ok ? 'certo : ' : 'FALHA : ') + nome + (det ? ' (' + det + ')' : ''));
  const espera = (ms = 40) => new Promise(ok => setTimeout(ok, ms));
  const ate = async (f, ms = 30000) => { const fim = Date.now() + ms; while (!f() && Date.now() < fim) await espera(250); return f(); };
  const visivel = e => e && !e.closest('[hidden]') && e.getClientRects().length > 0;
  const botao = t => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === t && visivel(b));
  const clicar = async t => { const b = botao(t); if (!b || b.disabled) return false; b.click(); await espera(); return true; };
  const sel = s => document.querySelector(s);
  const { CENAS, ACOES } = await import(new URL('js/conteudo.js', location.href).href);
  const SIM = new URLSearchParams(location.search).has('simular');
  const copia = () => JSON.stringify(C.progresso);
  const guardado = () => localStorage.getItem('ra-urbanizacao-v1');

  $('btConfirma').click(); await espera(200);
  document.querySelector(`input[value=${SIM ? 'chao' : 'carteira'}]`).checked = true;
  const nomesInicio = [botao('Iniciar em RA'), botao('Explorar sem câmera')];
  conferir('A abertura oferece Iniciar em RA e Explorar sem câmera, com Carteira e Chão da sala', nomesInicio.every(Boolean) && document.querySelectorAll('input[name=modo]').length === 2);
  if (SIM) {
    $('btRA').click(); await ate(() => C.ancora.fase === 'previa');
    conferir('Ensaio: prévia sobre a superfície e botão Fixar aqui', C.ancora.fase === 'previa' && C.maquete.previa.visible && !C.maquete.conteudo.visible && visivel($('btFixar')));
    conferir('Ensaio: chão com 1,80 m', $('valorAjuste').textContent.startsWith('1,80 m'));
    $('btFixar').click(); await ate(() => C.ancora.fase === 'fixada');
    const m0 = C.maquete.grupo.matrixWorld.elements.join(), cam = C.camera.position.clone(); C.camera.position.x += 1; await espera(3000);
    conferir('Ensaio: fixada, a maquete não segue a câmera', C.maquete.grupo.matrixWorld.elements.join() === m0); C.camera.position.copy(cam);
  } else { $('btTela').click(); await espera(300); }

  const comandos = ['btGiraEsq', 'btGiraDir', 'btMenos', 'btMais2', 'btReposicionar', 'btVoltar'];
  conferir('Girar, Diminuir, Aumentar, Reposicionar e Voltar à cena estão na tela', comandos.every(id => visivel($(id))));
  { const a = copia(), g = C.ancora.giro; $('btGiraEsq').click(); $('btMais2').click(); const mudou = C.ancora.giro === g + 15 && C.ancora.fator > 1; $('btMenos').click(); $('btGiraDir').click(); await espera();
    conferir('Giro de 15° e tamanho mudam sem alterar o progresso', mudou && copia() === a && C.ancora.giro === g); }

  let travaOk = true, preserva = true, explica = true, gabarito = true, pistaOk = true, retomadas = 0, escalas = new Set(), ordem = true, perdaOk = true, nq = 0;
  const FAZER = {
    c1: [() => clicar('2010'), () => clicar('Porcentagem'), () => clicar('1960'), () => clicar('1970')],
    c2: ['Colheitadeira', 'Mapa das propriedades', 'Abrir a fábrica', 'Seguir a família'].map(t => () => clicar(t)),
    c3: ['Sudeste', 'Sul', 'Centro-Oeste', 'Norte', 'Nordeste', 'Sudeste', 'Centro-Oeste'].map(t => () => clicar(t)),
    c4: ['Fazer os bairros crescerem', 'Mancha urbana', 'Fluxos', 'Limites', 'Cartões: conceitos e datas'].map(t => () => clicar(t)),
    c5: ['Camada Moradia', 'Camada Mobilidade', 'Camada Serviços', 'Acompanhar um morador até a escola', 'Esgoto a céu aberto que chega ao rio', 'Pouco acesso ao ônibus', 'Moradias precárias'].map(t => () => clicar(t)),
    c6: ['2. Com tratamento', '1. Sem tratamento', '3. Até o lixão', '4. Triagem e aterro'].map(t => () => clicar(t)),
    c7: ['Terreno', 'Rodovia', 'Incentivo fiscal', 'Mudar a fábrica para a cidade média'].map(t => () => clicar(t)),
  };
  for (let i = 0; i < 7; i++) {
    const c = CENAS[i];
    if (C.cena !== c.id || C.passo !== 'observar') ordem = false;
    escalas.add($('chipEscala').textContent.split(',')[0]);
    if (!$('btResponder')?.disabled) travaOk = false;
    for (const f of FAZER[c.id]) if (!(await f())) ordem = false;
    if (c.id === 'c4') conferir('Cena 4: cartões com 1973, 1974 e REGIC 2018', ['1973', '1974', 'REGIC 2018'].every(t => $('corpo').textContent.includes(t)));
    if (c.id === 'c1') conferir('Cena 1: fonte do dado no painel e no texto de apoio', /IBGE/.test(sel('#corpo canvas')?.ariaLabel || ''));
    if ($('btResponder')?.disabled) { travaOk = false; r.push('   tarefas pendentes em ' + c.id + ': ' + [...document.querySelectorAll('.tarefas li:not(.feita)')].map(x => x.textContent).join('; ')); }
    if (SIM && i === 3) {
      const a = copia(), pos = C.ancora.posicao.join();
      window.sim.perder(true); await ate(() => C.ancora.fase === 'perdida'); const avisou = $('instrucao').textContent === 'Aponte novamente para a superfície';
      window.sim.perder(false); await ate(() => C.ancora.fase === 'fixada');
      if (!avisou || copia() !== a || C.ancora.posicao.join() !== pos) perdaOk = false;
      $('btReposicionar').click(); await ate(() => C.ancora.fase === 'previa'); $('btFixar').click(); await ate(() => C.ancora.fase === 'fixada');
      if (copia() !== a) perdaOk = false;
    }
    $('btResponder').click(); await espera();
    for (const q of c.perguntas) {
      const op = k => sel(`#corpo .opcoes button[data-opcao="${k}"]`);
      await clicar('Ver pista');
      if (visivel($('folha')) || !visivel($('balao')) || !$('balaoTexto').textContent.includes(q.pista)) pistaOk = false;
      $('btReabrir').click(); await espera();
      if (!visivel($('folha')) || C.passo !== 'responder') pistaOk = false;
      const erros = nq++ % 3;
      for (let k = 0; k < erros; k++) {
        const a = C.progresso.cena; op(k + 1).click(); await espera();
        if (C.progresso.cena !== a || $('btAvancar')) preserva = false;
        if (!sel('#corpo .aviso-erro')?.textContent.includes(q.opcoes[k + 1].erro)) explica = false;
      }
      if (erros === 2 && sel('#corpo .comparacao')?.textContent.includes(q.retomada.comparacao[0])) retomadas++;
      if (guardado() !== copia()) preserva = false;
      op(0).click(); await espera(80);
      if (C.passo !== 'retorno' || !$('corpo').textContent.includes('Gabarito: ' + q.opcoes[0].t) || !$('corpo').textContent.includes(q.retorno)) gabarito = false;
      $('btAvancar').click(); await espera(150);
    }
  }
  conferir('As cenas 1 a 7 seguem na ordem, com todas as interações por botão', ordem);
  conferir('Responder só é liberado depois da interação', travaOk);
  conferir('Ver pista recolhe a pergunta, mostra a pista e permite voltar', pistaOk);
  conferir('O erro explica a diferença para a alternativa escolhida', explica);
  conferir('Errar não avança, e o progresso fica guardado', preserva);
  conferir('Dois erros trazem comparação curta e retomada', retomadas === 3, retomadas + ' de 3');
  conferir('O retorno mostra o gabarito comentado', gabarito);
  conferir('As três escalas aparecem identificadas', ['Escala: Brasil', 'Escala: rede de cidades', 'Escala: bairro'].every(e => escalas.has(e)), [...escalas].join(' / '));
  if (SIM) conferir('Ensaio: perda de rastreamento e reposicionamento preservam o progresso', perdaOk);

  // cena 8
  conferir('Chega ao conselho da cidade, na escala do bairro', C.cena === 'c8' && $('chipEscala').textContent === 'Escala: bairro');
  await clicar('Conferir o plano');
  conferir('Plano vazio não conclui e explica o que falta', C.passo === 'observar' && /Ainda falta/.test($('resultadoPlano')?.textContent || ''));
  const por = (a, l) => sel(`#corpo button[data-acao="${a}"][data-local="${l}"]`);
  por('rede', 'alto').click(); await espera(); por('casas', 'alto').click(); await espera();
  conferir('Com 6 créditos gastos, as outras ações ficam bloqueadas', por('onibus', 'alto').disabled && por('seletiva', 'alto').disabled && /0 de 6/.test($('corpo').textContent));
  sel('#corpo .acao.posta button:not([data-acao])'); // existe botão de retirar
  for (const id of ['esgoto', 'moradia', 'distancia']) { sel(`#corpo [data-escolher="${id}"]`).click(); await espera(); sel(`#corpo [data-ver="${id}"]`).click(); await espera(); }
  const escolher = async (s, v) => { const e = sel(s); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); await espera(); };
  await escolher('#corpo [data-ligar="esgoto"]', 'rede'); await escolher('#corpo [data-ligar="moradia"]', 'casas'); await escolher('#corpo [data-ligar="distancia"]', 'depois');
  await escolher('#corpo [data-campo="primeira"]', 'rede'); await escolher('#corpo [data-campo="pendencia"]', 'distancia');
  const escrever = (s, v) => { const e = sel(s); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); };
  escrever('#corpo textarea[data-campo="justPrioridade"]', 'O esgoto chega ao rio perto de muitas casas.');
  escrever('#corpo textarea[data-campo="justPendencia"]', 'Os créditos acabaram; a escola fica para depois.');
  await clicar('Conferir o plano');
  conferir('Plano coerente é aceito, com retorno qualitativo e pendência', C.passo === 'retorno' && /continua e pode orientar/.test($('corpo').textContent));
  $('btAvancar').click(); await espera(200);

  // síntese
  conferir('Abre a síntese', $('tituloFolha').textContent.startsWith('Síntese'));
  for (const [lugar, peca] of [['a', 'ind'], ['b', 'mec'], ['c', 'exodo'], ['d', 'aumento'], ['e', 'demanda'], ['f', 'conurbacao'], ['g', 'desconc']]) { sel(`#corpo [data-peca="${peca}"]`).click(); await espera(); sel(`#corpo [data-lugar="${lugar}"]`).click(); await espera(); }
  conferir('O esquema se completa por toque, sem arrastar', await clicar('Ir para o nosso bairro'));

  // nosso lugar
  await clicar('Montar o plano final');
  conferir('Registro local incompleto não conclui', visivel(sel('#corpo .aviso-erro')) && !visivel($('final')));
  escrever('#corpo [data-campo="lugar"]', 'Rua perto da escola (teste)');
  for (let i = 0; i < 3; i++) { escrever(`#corpo [data-campo="problema${i}"]`, 'Problema ' + (i + 1)); escrever(`#corpo [data-campo="evidencia${i}"]`, 'Evidência ' + (i + 1)); escrever(`#corpo [data-campo="proposta${i}"]`, 'Proposta ' + (i + 1)); }
  await clicar('Selo casa'); await clicar('Pôr o selo no centro');
  const cv = sel('#corpo canvas.croqui'); const b = cv.getBoundingClientRect();
  await clicar('Traço livre');
  const cv2 = sel('#corpo canvas.croqui'), b2 = cv2.getBoundingClientRect();
  const ev = (t, x, y) => cv2.dispatchEvent(new PointerEvent(t, { clientX: b2.left + x, clientY: b2.top + y, bubbles: true, pointerId: 1 }));
  ev('pointerdown', 20, 20); ev('pointermove', 60, 50); ev('pointerup', 60, 50);
  conferir('Croqui aceita selo por botão e traço livre', C.progresso.local.tracos.length === 2);
  await clicar('Montar o plano final'); await espera(200);
  const texto = $('finalCorpo').textContent;
  conferir('Plano final mostra conselho, esquema, os três problemas e o croqui', visivel($('final')) && ['FAZER PRIMEIRO', 'Êxodo rural', 'Rua perto da escola', 'Proposta 3'].every(t => texto.includes(t)) && !!$('finalCorpo').querySelector('canvas'));
  $('finalFechar').click(); await espera();
  conferir('Tudo fica guardado no navegador', guardado() === copia() && C.progresso.local.ok && C.progresso.sintese.ok && C.progresso.plano.ok);

  // evolução e revisão
  await clicar('Evolução'); const nomes = [$('corpo').textContent];
  for (let i = 0; i < 5; i++) { await clicar('Etapa seguinte'); nomes.push($('corpo').textContent); }
  conferir('A evolução percorre as seis etapas da expansão', /Etapa 1 de 6/.test(nomes[0]) && /Etapa 6 de 6/.test(nomes[5]));
  await clicar('Fechar a evolução');
  await clicar('Cenas'); await clicar('1. Mais gente na cidade (concluída)'); await espera(150);
  conferir('Dá para rever uma cena concluída, com gabarito', C.cena === 'c1' && $('corpo').textContent.includes('Gabarito: 1970') && C.progresso.concluidas.length === 8);
  await clicar('Voltar à cena atual');
  await clicar('Mais'); await clicar('Fontes e dados');
  conferir('Fontes e anos disponíveis', ['Lei Complementar nº 14', 'REGIC 2018', 'cap. 22'].every(t => $('painelCorpo').textContent.includes(t)));
  $('painelFechar').click();

  // reiniciar
  await clicar('Mais'); await clicar('Reiniciar atividade'); const pediu = visivel($('confirmar'));
  $('btCancela').click(); await espera(); const manteve = C.progresso.concluidas.length === 8;
  await clicar('Mais'); await clicar('Reiniciar atividade'); $('btConfirma').click(); await espera(200);
  conferir('Reiniciar pede confirmação; cancelar mantém e confirmar apaga', pediu && manteve && C.progresso.cena === 0 && C.cena === 'c1');
  window.resultadoDoTeste = r;
  return r.join('\n');
})();
