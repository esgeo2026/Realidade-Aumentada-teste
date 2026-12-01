// Teste do relevo: solta gotas e confere para onde elas vão descendo.
// Uso: node ferramentas/testar-relevo.js
'use strict';
const T = require('./terreno.js');
const { descer } = require('./caminhos.js');

const caixa = pts => [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))];
const [x0, x1, z0, z1] = caixa(T.contorno);
const r = { dentroOk: 0, dentroTotal: 0, foraOk: 0, foraTotal: 0, falhas: [] };

for (let x = x0; x <= x1; x += 0.0095) for (let z = z0; z <= z1; z += 0.0095) {
  if (!T.dentro(T.contorno, x, z)) continue;
  const interno = T.dentro(T.divisor, x, z);
  const dDiv = T.distLinha(T.divisor, x, z, true).d;
  if (dDiv < 0.006) continue; // em cima da crista não há um lado definido
  const dRio = T.maisPerto(T.todosOsCanais.map(p => [p.x, p.z]), x, z).d;
  if (!interno && (z > 0.105 && Math.abs(x - T.EXUTORIO[0]) < 0.08)) continue; // vale de saída
  const c = descer(x, z);
  if (interno) {
    r.dentroTotal++;
    if (c.fim === 'canal') r.dentroOk++; else r.falhas.push(['dentro', x.toFixed(3), z.toFixed(3), c.fim, dRio.toFixed(3)]);
  } else {
    r.foraTotal++;
    const cruzou = c.pontos.some(([px, pz]) => T.dentro(T.divisor, px, pz));
    if (!cruzou && c.fim === 'borda') r.foraOk++; else r.falhas.push(['fora', x.toFixed(3), z.toFixed(3), c.fim, cruzou ? 'cruzou' : '']);
  }
}
let sobe = 0;
for (const linha of [T.principal, ...T.afluentes.map(a => a.pts)]) for (let i = 1; i < linha.length; i++) if (linha[i].y > linha[i - 1].y + 1e-9) sobe++;

console.log(`Gotas dentro do divisor que chegam a um canal: ${r.dentroOk} de ${r.dentroTotal}`);
console.log(`Gotas fora do divisor que saem sem cruzar a crista: ${r.foraOk} de ${r.foraTotal}`);
console.log(`Trechos de rio que sobem (deve ser 0): ${sobe}`);
if (r.falhas.length) console.log('Falhas (até 25):', r.falhas.slice(0, 25));
process.exitCode = (r.dentroOk / r.dentroTotal > 0.98 && r.foraOk / r.foraTotal > 0.98 && sobe === 0) ? 0 : 1;
