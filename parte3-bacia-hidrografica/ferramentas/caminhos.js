// Caminho de uma gota: desce sempre pelo lado mais baixo do relevo.
'use strict';
const T = require('./terreno.js');

function descer(x, z) {
  const pontos = [[x, z]];
  const canais = [T.principalXZ, ...T.afluentes.map(a => a.xz)];
  for (let passo = 0; passo < 500; passo++) {
    for (let c = 0; c < canais.length; c++) {
      const q = T.distLinha(canais[c], x, z, false);
      if (q.d < 0.0042) return { pontos, fim: 'canal', canal: c, indice: Math.min(canais[c].length - 1, q.i + 1) };
    }
    // procura em volta o ponto mais baixo
    const h = T.altura(x, z); let melhor = null, hm = h - 1e-6;
    for (let a = 0; a < 24; a++) {
      const nx = x + 0.0028 * Math.cos(a * Math.PI / 12), nz = z + 0.0028 * Math.sin(a * Math.PI / 12);
      const hn = T.altura(nx, nz);
      if (hn < hm) { hm = hn; melhor = [nx, nz]; }
    }
    if (!melhor) return { pontos, fim: 'parou' };
    [x, z] = melhor; pontos.push(melhor);
    if (!T.dentro(T.contorno, x, z)) return { pontos, fim: 'borda' };
  }
  return { pontos, fim: 'longo' };
}

// caminho completo até o fim da maquete: encosta, afluente, rio principal, saída
function caminhoAteSaida(x, z) {
  const c = descer(x, z);
  if (c.fim !== 'canal') return null;
  const trechos = { encosta: c.pontos, afluente: [], principal: [] };
  let k = c.indice;
  if (c.canal > 0) {
    const af = T.afluentes[c.canal - 1];
    trechos.afluente = af.xz.slice(c.indice);
    k = af.confluencia;
  }
  trechos.principal = T.principalXZ.slice(k);
  return { ...trechos, canal: c.canal };
}

module.exports = { descer, caminhoAteSaida };
