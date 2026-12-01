// Teste do atraso do rio. Uso: node ferramentas/testar-simulacao.mjs
import { novoEstado, avancar, nomeDoNivel } from '../js/simulacao.js';

let falhas = 0;
const conferir = (nome, ok, detalhe) => { console.log((ok ? '  certo : ' : '  FALHA : ') + nome + (detalhe ? ' (' + detalhe + ')' : '')); if (!ok) falhas++; };

function roteiro(fases, mostrar) {
  const e = novoEstado(), serie = []; let t = 0;
  for (const [tipo, dur] of fases) {
    e.tipo = tipo;
    for (let i = 0; i < dur * 10; i++) { avancar(e, 0.1); t += 0.1; serie.push({ t, tipo, chuva: e.chuva, a: e.nivelAfluentes, r: e.nivelRio }); }
  }
  if (mostrar) for (let i = 49; i < serie.length; i += 50) { const s = serie[i]; console.log(`  t=${s.t.toFixed(0).padStart(3)}s ${s.tipo.padEnd(8)} afluentes=${s.a.toFixed(2)} rio=${s.r.toFixed(2)} ${nomeDoNivel(s.r)}`); }
  return { e, serie };
}
const quando = (serie, f) => { const s = serie.find(f); return s ? s.t : Infinity; };

console.log('Chuva forte por 30 s e depois sem chuva');
const A = roteiro([['forte', 30], ['nenhuma', 150]], true);
const pico = A.serie.reduce((m, s) => s.r > m.r ? s : m);
const noFim = A.serie.find(s => s.t >= 30);
conferir('Os afluentes sobem antes do rio principal', quando(A.serie, s => s.a >= 1) < quando(A.serie, s => s.r >= 1));
conferir('O rio sobe com atraso: aos 5 s ainda está normal', A.serie.find(s => s.t >= 5).r < 0.2);
conferir('O rio continua subindo depois que a chuva para', pico.t > 33 && pico.r > noFim.r + 0.15, `no fim da chuva ${noFim.r.toFixed(2)}, pico ${pico.r.toFixed(2)} aos ${pico.t.toFixed(0)} s`);
conferir('Chuva forte e prolongada extravasa', pico.r > 1.7);
conferir('O rio volta ao normal', A.e.nivelRio < 0.15, A.e.nivelRio.toFixed(2));

console.log('Chuva forte que diminui para leve aos 24 s');
const D = roteiro([['forte', 24], ['leve', 30]], false);
const aos24 = D.serie.find(s => s.t >= 24).r, depois = Math.max(...D.serie.filter(s => s.t > 24).map(s => s.r));
conferir('O rio continua subindo depois que a chuva diminui', depois > aos24 + 0.15, `${aos24.toFixed(2)} para ${depois.toFixed(2)}`);

console.log('Chuva leve por 4 minutos');
const B = roteiro([['leve', 240]], false);
conferir('Chuva leve não faz o rio transbordar', Math.max(...B.serie.map(s => s.r)) < 1, Math.max(...B.serie.map(s => s.r)).toFixed(2));
conferir('Chuva leve gera algum escoamento', B.e.encosta > 0.05);

console.log('Chuva forte e curta (8 s)');
const C = roteiro([['forte', 8], ['nenhuma', 90]], false);
conferir('Chuva forte e curta não extravasa', Math.max(...C.serie.map(s => s.r)) <= 1.05, Math.max(...C.serie.map(s => s.r)).toFixed(2));

const z = novoEstado();
conferir('Estado novo (Reiniciar) começa no nível normal', z.nivelRio === 0 && z.nivelAfluentes === 0 && z.umidade === 0);
process.exitCode = falhas ? 1 : 0;
