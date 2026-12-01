// Relevo da bacia fictícia. Todas as medidas em metros (a maquete cabe em uma carteira).
// Eixos: x = largura, z = comprimento (cabeceiras em z negativo, saída em z positivo), y = altura.
// A altura é construída a partir da rede de rios e do divisor, para a água sempre descer do lado certo.
'use strict';

// ---------- desenho da bacia (o que dá para mudar) ----------
const EXUTORIO = [0.012, 0.135];
// Contorno do divisor de águas, em forma de folha. Começa e termina no exutório.
const DIVISOR_PTS = [EXUTORIO, [0.055, 0.120], [0.095, 0.078], [0.119, 0.020], [0.113, -0.047], [0.086, -0.107],
  [0.046, -0.151], [0.000, -0.176], [-0.050, -0.156], [-0.093, -0.111], [-0.119, -0.050], [-0.123, 0.016],
  [-0.101, 0.073], [-0.055, 0.116]];
// Rio principal, da nascente até a borda da maquete (continua depois do exutório).
const PRINCIPAL_PTS = [[0.000, -0.138], [-0.006, -0.103], [0.004, -0.068], [-0.006, -0.032], [0.006, 0.004],
  [-0.002, 0.040], [0.013, 0.070], [0.003, 0.102], EXUTORIO, [0.019, 0.175]];
// Afluentes, da nascente até perto do encontro com o rio principal (as nervuras da folha).
const AFLUENTES_PTS = [
  { pts: [[0.058, -0.124], [0.031, -0.108]], z: -0.088 },
  { pts: [[-0.064, -0.108], [-0.034, -0.086]], z: -0.058 },
  { pts: [[0.083, -0.068], [0.044, -0.050]], z: -0.024 },
  { pts: [[-0.091, -0.050], [-0.049, -0.023]], z: 0.006 },
  { pts: [[0.087, 0.000], [0.047, 0.017]], z: 0.040 },
  { pts: [[-0.087, 0.020], [-0.046, 0.039]], z: 0.066 },
];
const MARGEM_FORA = 0.030;   // faixa de terreno do outro lado do divisor
const FIM_Z = 0.172;         // face da frente da maquete (por onde o rio sai)

// Rio principal: meia largura do canal, altura da margem e três alturas da água.
const CANAL = { meiaLargura: 0.0065, margem: 0.0048, niveis: [0.0018, 0.0041, 0.0070] };

// ---------- utilidades ----------
const lerp = (a, b, t) => a + (b - a) * t;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function catmull(pts, passos, fechado) {
  const n = pts.length, out = [];
  const P = i => fechado ? pts[(i + n) % n] : pts[limitar(i, 0, n - 1)];
  const ultimo = fechado ? n : n - 1;
  for (let i = 0; i < ultimo; i++) {
    const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < passos; k++) {
      const t = k / passos, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(c => 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3)));
    }
  }
  if (!fechado) out.push(pts[n - 1].slice());
  return out;
}
function reamostrar(linha, passo) {
  const out = [linha[0].slice()]; let resto = passo;
  for (let i = 1; i < linha.length; i++) {
    let [ax, az] = linha[i - 1]; const [bx, bz] = linha[i];
    let d = Math.hypot(bx - ax, bz - az);
    while (d >= resto) {
      const t = resto / d; ax = lerp(ax, bx, t); az = lerp(az, bz, t);
      out.push([ax, az]); d -= resto; resto = passo;
    }
    resto -= d;
  }
  const f = linha[linha.length - 1], u = out[out.length - 1];
  if (Math.hypot(f[0] - u[0], f[1] - u[1]) > passo * 0.2) out.push(f.slice()); else out[out.length - 1] = f.slice();
  return out;
}
function maisPerto(linha, x, z) {
  let d2 = Infinity, i = 0;
  for (let k = 0; k < linha.length; k++) {
    const q = (linha[k][0] - x) ** 2 + (linha[k][1] - z) ** 2;
    if (q < d2) { d2 = q; i = k; }
  }
  return { d: Math.sqrt(d2), i };
}
// distância até a linha (considerando os segmentos), com o índice e a fração do ponto mais próximo
function distLinha(linha, x, z, fechado) {
  let melhor = Infinity, idx = 0, frac = 0;
  const n = fechado ? linha.length : linha.length - 1;
  for (let k = 0; k < n; k++) {
    const a = linha[k], b = linha[(k + 1) % linha.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const t = limitar(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const q = (a[0] + dx * t - x) ** 2 + (a[1] + dz * t - z) ** 2;
    if (q < melhor) { melhor = q; idx = k; frac = t; }
  }
  return { d: Math.sqrt(melhor), i: idx, t: frac };
}
function dentro(poli, x, z) {
  let d = false;
  for (let i = 0, j = poli.length - 1; i < poli.length; j = i++) {
    const [xi, zi] = poli[i], [xj, zj] = poli[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d;
  }
  return d;
}
function ruido(x, z) {
  return Math.sin(x * 173 + z * 61) * 0.5 + Math.sin(z * 211 - x * 97) * 0.3 + Math.sin((x + z) * 389) * 0.2;
}

// ---------- linhas ----------
const divisor = reamostrar(catmull(DIVISOR_PTS, 24, true).concat([EXUTORIO]), 0.003).slice(0, -1);

function perfil(z) { // altura do leito do rio principal, sempre descendo em direção a +z
  const P = [[-0.138, 0.052], [-0.100, 0.040], [-0.060, 0.031], [-0.010, 0.0235], [0.040, 0.0180], [0.090, 0.0148], [0.135, 0.0128], [0.176, 0.0114]];
  if (z <= P[0][0]) return P[0][1];
  for (let i = 1; i < P.length; i++) if (z <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
  return P[P.length - 1][1];
}
const principal = reamostrar(catmull(PRINCIPAL_PTS, 24, false), 0.003).map(([x, z]) => ({ x, z, y: perfil(z) }));
const principalXZ = principal.map(p => [p.x, p.z]);

const afluentes = AFLUENTES_PTS.map(a => {
  // encontro: ponto do rio principal na altura z escolhida
  let k = 0; principal.forEach((p, i) => { if (Math.abs(p.z - a.z) < Math.abs(principal[k].z - a.z)) k = i; });
  const fim = principal[k];
  const meio = a.pts[1];
  const quase = [lerp(meio[0], fim.x, 0.62), lerp(meio[1], fim.z, 0.66)];
  const linha = reamostrar(catmull([a.pts[0], meio, quase, [fim.x, fim.z]], 24, false), 0.003);
  const subida = 0.019 + 0.004 * Math.abs(a.z);
  const pts = linha.map(([x, z], i) => {
    const s = 1 - i / (linha.length - 1); // 1 na nascente, 0 no encontro
    return { x, z, y: fim.y + subida * Math.pow(s, 1.02) };
  });
  return { pts, xz: pts.map(p => [p.x, p.z]), confluencia: k };
});
const todosOsCanais = principal.concat(...afluentes.map(a => a.pts));

// contorno da maquete: divisor afastado para fora, cortado na frente
const contorno = (() => {
  const n = divisor.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = divisor[(i - 4 + n) % n], b = divisor[(i + 4) % n];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]); const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
    const p = divisor[i];
    if (dentro(divisor, p[0] + nx * 0.004, p[1] + nz * 0.004)) { nx = -nx; nz = -nz; }
    out.push([p[0] + nx * MARGEM_FORA, p[1] + nz * MARGEM_FORA]);
  }
  // perto da saída, o bloco vai até a face da frente
  const frente = out.filter(([x, z]) => !(z > 0.128 && Math.abs(x - EXUTORIO[0]) < 0.075));
  let corte = frente.findIndex((p, i) => { const q = frente[(i + 1) % frente.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
  if (corte < 0) corte = 0;
  const A = frente[corte], B = frente[(corte + 1) % frente.length];
  const lado = A[0] > B[0] ? 1 : -1;
  const ponte = [[EXUTORIO[0] + 0.060 * lado, FIM_Z], [EXUTORIO[0] - 0.060 * lado, FIM_Z]];
  const semDobras = frente.slice(corte + 1).concat(frente.slice(0, corte + 1));
  const bruto = semDobras.concat(ponte);
  return reamostrar(bruto.concat([bruto[0]]), 0.0035).slice(0, -1);
})();

// ---------- altura ----------
function alturaCrista(x, z) { // altura do divisor perto do ponto (x, z)
  const P = [[-0.176, 0.100], [-0.120, 0.092], [-0.050, 0.081], [0.020, 0.064], [0.080, 0.049], [0.135, 0.036], [0.175, 0.030]];
  let h = P[0][1];
  for (let i = 1; i < P.length; i++) {
    if (z >= P[i - 1][0]) h = lerp(P[i - 1][1], P[i][1], limitar((z - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), 0, 1));
  }
  return h + 0.0045 * Math.sin(x * 95 + z * 40) + 0.003 * Math.sin(z * 150 - x * 55);
}
function alturaCanalProxima(x, z) { // média das alturas dos canais, com peso maior para o mais perto
  let soma = 0, pesos = 0, dmin = Infinity;
  for (const p of todosOsCanais) {
    const d2 = (p.x - x) ** 2 + (p.z - z) ** 2;
    const w = 1 / ((d2 + 2e-5) ** 2.5);
    soma += p.y * w; pesos += w; if (d2 < dmin) dmin = d2;
  }
  return { base: soma / pesos, d: Math.sqrt(dmin) };
}
function larguraPlanicie(z, lado) { // planície só no trecho baixo; maior do lado esquerdo
  const s = suave(0.012, 0.065, z);
  return s * (lado < 0 ? 0.043 : 0.027);
}
function alturaBruta(x, z) {
  const canal = alturaCanalProxima(x, z);
  const div = distLinha(divisor, x, z, true);
  const dEx = Math.hypot(x - EXUTORIO[0], z - EXUTORIO[1]);
  const pDiv = divisor[div.i];
  const pertoSaida = suave(0.006, 0.075, Math.hypot(pDiv[0] - EXUTORIO[0], pDiv[1] - EXUTORIO[1]));
  const crista = lerp(perfil(pDiv[1]) + 0.009, alturaCrista(pDiv[0], pDiv[1]), pertoSaida);
  const interno = dentro(divisor, x, z);
  let h;
  if (interno) {
    const t = canal.d / (canal.d + div.d + 1e-6);
    h = canal.base + (crista - canal.base) * (0.42 * t + 0.58 * Math.pow(t, 1.7));
    h += ruido(x, z) * 0.0009 * Math.sin(Math.PI * limitar(t, 0, 1));
  } else {
    h = crista - 0.60 * div.d + ruido(x, z) * 0.0008 * suave(0.004, 0.015, div.d);
  }
  // rio principal: planície de inundação e canal
  const rp = distLinha(principalXZ, x, z, false);
  const a = principal[rp.i], b = principal[Math.min(rp.i + 1, principal.length - 1)];
  const leito = lerp(a.y, b.y, rp.t);
  const lado = (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) > 0 ? -1 : 1; // -1 = esquerda da tela (x menor)
  const cw = CANAL.meiaLargura;
  const lp = larguraPlanicie(leito === undefined ? z : z, lado);
  if (lp > 0.002 && rp.d < cw + lp + 0.022 && z > 0.0) {
    const plano = leito + CANAL.margem + Math.max(0, rp.d - cw) * 0.035;
    const peso = (1 - suave(cw + lp, cw + lp + 0.020, rp.d)) * suave(0.012, 0.045, z);
    h = lerp(h, plano, peso);
  }
  if (rp.d < cw * 1.45) {
    const u = rp.d / cw;
    const perfilCanal = leito + CANAL.margem * Math.pow(Math.min(u, 1), 3);
    h = u <= 1 ? perfilCanal : lerp(perfilCanal, Math.max(h, perfilCanal), suave(1, 1.45, u));
  }
  // afluentes: sulco estreito
  for (const af of afluentes) {
    const q = distLinha(af.xz, x, z, false);
    if (q.d < 0.0055) {
      const p0 = af.pts[q.i], p1 = af.pts[Math.min(q.i + 1, af.pts.length - 1)];
      const y = lerp(p0.y, p1.y, q.t);
      if (rp.d > cw) h = Math.min(h, lerp(y - 0.0006, h, suave(0.0018, 0.0055, q.d)));
    }
  }
  // fora do divisor, o terreno não pode ficar abaixo do rio ao lado (senão vira um falso lago)
  if (!interno && z > 0.02 && rp.d > cw + 0.010) h = Math.max(h, leito + 0.0092 - Math.max(0, rp.d - 0.06) * 0.1);
  return Math.max(0.0105, h);
}

// ---------- grade de alturas sem buracos ----------
// Preenche as pequenas depressões (técnica usada em modelos de relevo), para toda gota ter por onde descer.
const GRADE = (() => {
  const passo = 0.0021;
  const xs = contorno.map(p => p[0]), zs = contorno.map(p => p[1]);
  const x0 = Math.min(...xs) - passo, z0 = Math.min(...zs) - passo;
  const nx = Math.ceil((Math.max(...xs) + passo - x0) / passo) + 1;
  const nz = Math.ceil((Math.max(...zs) + passo - z0) / passo) + 1;
  const h = new Float64Array(nx * nz), visto = new Uint8Array(nx * nz);
  const fila = []; // monte binário [altura, índice]
  const por = (v, i) => { let k = fila.push([v, i]) - 1; while (k > 0) { const p = (k - 1) >> 1; if (fila[p][0] <= v) break; [fila[p], fila[k]] = [fila[k], fila[p]]; k = p; } };
  const tirar = () => { const topo = fila[0], fim = fila.pop(); if (fila.length) { fila[0] = fim; let k = 0; for (;;) { let m = k; for (const f of [2 * k + 1, 2 * k + 2]) if (f < fila.length && fila[f][0] < fila[m][0]) m = f; if (m === k) break; [fila[m], fila[k]] = [fila[k], fila[m]]; k = m; } } return topo; };
  const canais = [principalXZ, ...afluentes.map(a => a.xz)];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * passo, z = z0 + j * passo, k = j * nx + i;
    h[k] = alturaBruta(x, z);
    const noCanal = canais.some(c => distLinha(c, x, z, false).d < 0.0036);
    if (noCanal || !dentro(contorno, x, z)) { visto[k] = 1; por(h[k], k); }
  }
  while (fila.length) {
    const [v, k] = tirar(), i = k % nx, j = (k - i) / nx;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const a = i + di, b = j + dj, q = b * nx + a;
      if (a < 0 || b < 0 || a >= nx || b >= nz || visto[q]) continue;
      visto[q] = 1; h[q] = Math.max(h[q], v + 0.00007 * Math.hypot(di, dj)); por(h[q], q);
    }
  }
  return { passo, x0, z0, nx, nz, h };
})();
function altura(x, z) { // interpola a grade pelos mesmos triângulos da malha 3D
  const { passo, x0, z0, nx, nz, h } = GRADE;
  const u = limitar((x - x0) / passo, 0, nx - 1.001), v = limitar((z - z0) / passo, 0, nz - 1.001);
  const i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, k = j * nx + i;
  return fu + fv <= 1 ? h[k] + (h[k + 1] - h[k]) * fu + (h[k + nx] - h[k]) * fv
    : h[k + nx + 1] + (h[k + nx] - h[k + nx + 1]) * (1 - fu) + (h[k + 1] - h[k + nx + 1]) * (1 - fv);
}

module.exports = { GRADE, alturaBruta,
  EXUTORIO, CANAL, FIM_Z, divisor, principal, principalXZ, afluentes, contorno, todosOsCanais,
  altura, dentro, distLinha, maisPerto, reamostrar, catmull, perfil, lerp, limitar, suave, ruido,
};
