// Teste de validação dentro da página. Abra a atividade pelo servidor local, abra o console
// do navegador (F12), cole este arquivo inteiro e aperte Enter. Ao terminar, recarregue a página.
await (async () => {
  const $ = id => document.getElementById(id), B = window.bacia, r = [];
  const conferir = (nome, ok, detalhe = '') => r.push((ok ? 'certo : ' : 'FALHA : ') + nome + (detalhe ? ' (' + detalhe + ')' : ''));
  const quadros = (ms = 1800) => new Promise(ok => setTimeout(ok, ms));
  const { Vector3 } = await import('three');
  const D = B.dados;
  const malha = n => B.pecas[n].isMesh ? B.pecas[n] : B.pecas[n].children[0];

  $('btReiniciar').click(); await quadros();
  conferir('Os cinco botões pedidos existem', ['Ver divisor', 'Seguir a água', 'Simular chuva', 'Ver corte', 'Reiniciar'].every(t => [...document.querySelectorAll('.principais button')].some(b => b.textContent === t)));

  // 1. corte acompanha a maquete
  $('btCorte').click(); document.querySelector('[data-chuva=forte]').click(); $('btPausa').click();
  const agua = malha('Agua_Rio_Principal'), pos = agua.geometry.attributes.position, morf = agua.geometry.morphAttributes.position;
  let iV = 0, melhor = 9;
  const meioRio = D.corte.perfil.reduce((m, p) => p[3] < m[3] ? p : m);
  for (let i = 0; i < pos.count; i++) { const d = Math.hypot(pos.getX(i) - meioRio[0], pos.getZ(i) - D.corte.z); if (d < melhor) { melhor = d; iV = i; } }
  let maior = 0; const niveisVistos = new Set();
  $('btPausa').click();
  for (const [tipo, seg] of [['forte', 8], ['forte', 8], ['forte', 12], ['nenhuma', 6], ['nenhuma', 20], ['nenhuma', 120]]) {
    document.querySelector(`[data-chuva=${tipo}]`).click(); B.avancar(seg); await quadros();
    $('btPausa').click(); await quadros(900); B.avancar(0); await quadros(900);
    const w = agua.morphTargetInfluences;
    const y3d = pos.getY(iV) + w[0] * morf[0].getY(iV) + w[1] * morf[1].getY(iV);
    maior = Math.max(maior, Math.abs(y3d - Number($('corte').dataset.alturaAgua)));
    niveisVistos.add($('valorRio').textContent.split(',')[0] + ' ' + $('corte').dataset.larguraMolhada);
    $('btPausa').click();
  }
  conferir('A altura da água no corte é a mesma da maquete', maior < 0.0004, 'maior diferença ' + (maior * 1000).toFixed(2) + ' mm');
  const larguras = [...niveisVistos].map(t => t.split(' '));
  const L = nome => Math.max(0, ...larguras.filter(l => l[0] === nome).map(l => +l[1]));
  conferir('No corte, a água extravasada ocupa área bem mais larga', L('extravasado') > 3 * L('normal'), `normal ${(L('normal') * 100).toFixed(1)} cm, extravasado ${(L('extravasado') * 100).toFixed(1)} cm`);

  // 2. reiniciar
  document.querySelector('[data-chuva=forte]').click(); B.avancar(30); await quadros();
  const antes = B.estado.nivelRio;
  $('btNomes').click(); $('btReiniciar').click(); await quadros(2500);
  conferir('Reiniciar volta ao nível normal', antes > 1.5 && B.estado.nivelRio === 0 && agua.morphTargetInfluences.every(v => v === 0) && malha('Agua_Afluentes').morphTargetInfluences.every(v => v === 0), `antes ${antes.toFixed(2)}, depois ${B.estado.nivelRio}`);
  conferir('Reiniciar fecha as folhas e para a chuva', $('painelCorte').hidden && $('painelChuva').hidden && $('cartaoInfo').hidden && B.estado.tipo === 'nenhuma' && Number($('corte').dataset.nivel) === 0 && $('valorRio').textContent === 'normal' && $('btNomes').textContent === 'Esconder nomes');

  // 3. seguir a água
  $('btSeguir').click(); await quadros(600);
  const dentroPoli = (x, z) => { let d = false; const P = D.divisor; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][2] > z) !== (P[j][2] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][2]) / (P[j][2] - P[i][2]) + P[i][0]) d = !d; return d; };
  const textos = new Set(); let g;
  for (let i = 0; i < 60; i++) { g = B.passoGota(0.5); textos.add($('infoTexto').textContent.slice(0, 30)); if (!g || g.fim) break; }
  conferir('A gota passa por encosta, afluente, rio principal e saída', textos.size >= 4, textos.size + ' explicações');
  conferir('A gota termina além do exutório', g && g.fim && g.pos[2] > D.exutorio[2]);
  const botaoFora = [...$('infoBotoes').children].find(b => /fora do divisor/.test(b.textContent));
  conferir('Depois aparece o botão da gota de fora', !!botaoFora);
  botaoFora?.click(); await quadros(600);
  for (let i = 0; i < 60; i++) { g = B.passoGota(0.5); if (!g || g.fim) break; }
  conferir('O percurso de fora nunca entra no divisor', D.gotaFora.every(p => !dentroPoli(p[0], p[2])));
  const a = D.gotaFora[0], z = D.gotaFora[D.gotaFora.length - 1];
  conferir('A gota de fora desce e se afasta da bacia', z[1] < a[1] && Math.hypot(z[0], z[2]) > Math.hypot(a[0], a[2]));
  const d = D.gotaDentro.encosta[0];
  conferir('A primeira gota começa dentro do divisor', dentroPoli(d[0], d[2]));

  // 4. rótulos
  $('btReiniciar').click(); await quadros(2500);
  const { ROTULOS } = await import(new URL('js/conteudo.js', location.href).href);
  const pedidos = ['nascente', 'afluente', 'confluencia', 'principal', 'divisor', 'montante', 'jusante', 'mataciliar', 'exutorio'];
  conferir('Os nove termos pedidos têm explicação', pedidos.every(id => ROTULOS[id]?.texto.length > 40));

  // 5. desafio: toque na maquete
  const tocar = async p => {
    B.camera.updateMatrixWorld(); const v = new Vector3(p[0], p[1], p[2]).project(B.camera), c = B.renderer.domElement.getBoundingClientRect();
    const o = { clientX: c.left + (v.x + 1) / 2 * c.width, clientY: c.top + (1 - v.y) / 2 * c.height, bubbles: true };
    B.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', o)); B.renderer.domElement.dispatchEvent(new PointerEvent('pointerup', o)); await quadros(500);
  };
  $('btVista').click(); await quadros(5000); $('btDesafio').click(); await quadros(6000);
  $('btVista').click(); await quadros(9000);
  await tocar([0, 0.027, -0.02]);
  conferir('Desafio: toque no meio da bacia não conta como divisor', /Ainda não/.test($('infoTexto').textContent));
  const pd = D.divisor.reduce((m, p) => p[0] < m[0] ? p : m);
  await tocar(pd);
  conferir('Desafio: toque no divisor é aceito', /Isso mesmo/.test($('infoTexto').textContent));
  [...$('infoBotoes').children].find(b => b.textContent === 'Próxima')?.click(); await quadros(6000);
  await tocar(D.exutorio);
  conferir('Desafio: toque no exutório é aceito', /Isso mesmo/.test($('infoTexto').textContent));
  [...$('infoBotoes').children].find(b => b.textContent === 'Próxima')?.click(); await quadros(500);
  $('infoBotoes').children[0]?.click();
  conferir('Desafio: pergunta do atraso responde com explicação', /afluentes/.test($('infoTexto').textContent));
  $('btReiniciar').click();
  window.resultadoDoTeste = r;
  return r.join('\n');
})();
