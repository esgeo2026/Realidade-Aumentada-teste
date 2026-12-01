// Gera a maquete 3D da bacia hidrográfica (modelo/bacia.glb), toda feita por código.
// Uso: node ferramentas/gerar-bacia.js
// Cada elemento é uma peça separada, para o programa ligar, desligar e animar.
'use strict';
const fs = require('fs');
const path = require('path');
const T = require('./terreno.js');
const { descer, caminhoAteSaida } = require('./caminhos.js');
const { lerp, limitar, suave, ruido, altura, dentro, distLinha, CANAL } = T;

let semente = 7;
const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
const entre = (a, b) => a + (b - a) * sorte();
const r5 = v => Math.round(v * 1e5) / 1e5;
const ponto3 = (x, z, acima = 0) => [r5(x), r5(altura(x, z) + acima), r5(z)];
const mistura = (a, b, t) => a.map((c, i) => lerp(c, b[i], limitar(t, 0, 1)));
const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

// ---------- montador de malhas ----------
function Malha() { return { pos: [], cor: [], idx: [] }; }
function vert(m, p, c) { m.pos.push(p[0], p[1], p[2]); m.cor.push(c[0], c[1], c[2]); return m.pos.length / 3 - 1; }
function tri(m, a, b, c, cor) { const i = vert(m, a, cor), j = vert(m, b, cor), k = vert(m, c, cor); m.idx.push(i, j, k); }
function quad(m, a, b, c, d, cor) { tri(m, a, b, c, cor); tri(m, a, c, d, cor); }
function caixa(m, cx, cy, cz, lx, ly, lz, giro, cor) {
  const c = Math.cos(giro), s = Math.sin(giro);
  const P = (a, b, d) => [cx + a * lx / 2 * c + d * lz / 2 * s, cy + b * ly / 2, cz - a * lx / 2 * s + d * lz / 2 * c];
  const escura = cor.map(v => v * 0.82);
  quad(m, P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), cor);
  quad(m, P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), cor);
  quad(m, P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), escura);
  quad(m, P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), escura);
  quad(m, P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), cor);
}
function esfera(m, c, rx, ry, rz, cor, aneis = 6, gomos = 9, sombra = 0) {
  const P = (a, b) => {
    const t = Math.PI * a / aneis, f = 2 * Math.PI * b / gomos;
    return [c[0] + rx * Math.sin(t) * Math.cos(f), c[1] + ry * Math.cos(t), c[2] - rz * Math.sin(t) * Math.sin(f)];
  };
  for (let a = 0; a < aneis; a++) for (let b = 0; b < gomos; b++) {
    const k = cor.map(v => v * (1 - sombra * (a / aneis)));
    if (a > 0) tri(m, P(a, b), P(a + 1, b + 1), P(a, b + 1), k);
    if (a < aneis - 1) tri(m, P(a, b), P(a + 1, b), P(a + 1, b + 1), k);
  }
}
function cone(m, base, raio, alt, cor, lados = 6) {
  const topo = [base[0], base[1] + alt, base[2]];
  for (let i = 0; i < lados; i++) {
    const a = 2 * Math.PI * i / lados, b = 2 * Math.PI * (i + 1) / lados;
    tri(m, [base[0] + raio * Math.cos(a), base[1], base[2] + raio * Math.sin(a)], topo,
      [base[0] + raio * Math.cos(b), base[1], base[2] + raio * Math.sin(b)], cor.map(v => v * (0.82 + 0.26 * Math.abs(Math.cos(a + 0.6)))));
  }
}
// fita apoiada no relevo, ao longo de uma linha
function fita(m, linha, largura, acima, cor) {
  const bordas = linha.map(([x, z], i) => {
    const a = linha[Math.max(0, i - 1)], b = linha[Math.min(linha.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz) || 1; nx = nx / l * largura / 2; nz = nz / l * largura / 2;
    return [ponto3(x + nx, z + nz, acima), ponto3(x, z, acima + 0.0003), ponto3(x - nx, z - nz, acima)];
  });
  for (let i = 1; i < bordas.length; i++) for (let k = 0; k < 2; k++) quad(m, bordas[i - 1][k], bordas[i][k], bordas[i][k + 1], bordas[i - 1][k + 1], cor);
}

// ---------- áreas especiais ----------
const SOLO = { x: -0.074, z: -0.004, rx: 0.017, rz: 0.012 };
const CULTIVO = { x: -0.036, z: 0.084, lx: 0.036, lz: 0.030, giro: 0.28 };
const CASAS = [[0.050, 0.077], [0.064, 0.071], [0.060, 0.089], [0.074, 0.084], [0.050, 0.101], [0.066, 0.104]];
const ESTRADA = T.reamostrar(T.catmull([[0.136, 0.030], [0.102, 0.052], [0.072, 0.062], [0.056, 0.086], [0.059, 0.112], [0.050, 0.140], [0.056, 0.170]], 20, false), 0.003)
  .filter(([x, z]) => dentro(T.contorno, x, z));
const noSolo = (x, z, f = 1) => ((x - SOLO.x) / (SOLO.rx * f)) ** 2 + ((z - SOLO.z) / (SOLO.rz * f)) ** 2 < 1 + ruido(x * 3, z * 3) * 0.22;
function noCultivo(x, z, folga = 0) {
  const c = Math.cos(CULTIVO.giro), s = Math.sin(CULTIVO.giro), dx = x - CULTIVO.x, dz = z - CULTIVO.z;
  return Math.abs(dx * c - dz * s) < CULTIVO.lx / 2 + folga && Math.abs(dx * s + dz * c) < CULTIVO.lz / 2 + folga;
}
const dPrincipal = (x, z) => distLinha(T.principalXZ, x, z, false).d;
const dAfluente = (x, z) => Math.min(...T.afluentes.map(a => distLinha(a.xz, x, z, false).d));
const dDivisor = (x, z) => distLinha(T.divisor, x, z, true).d;
const ladoDireito = (x, z) => { const q = distLinha(T.principalXZ, x, z, false); return x > T.principalXZ[q.i][0]; };

// ---------- terreno ----------
function corTerreno(x, z, y) {
  const n = ruido(x * 1.7, z * 1.7), n2 = ruido(z * 4.1, x * 3.3);
  const interno = dentro(T.divisor, x, z);
  let c = ladoDireito(x, z) ? mistura(rgb('2f5a2b'), rgb('47702f'), 0.5 + n * 0.6) : mistura(rgb('6f9a3f'), rgb('93aa52'), 0.5 + n * 0.7);
  if (dPrincipal(x, z) < 0.045 && z > 0.03) c = mistura(c, rgb('8db64a'), 0.7 * suave(0.03, 0.07, z));
  const rocha = suave(0.062, 0.092, y + n2 * 0.008);
  c = mistura(c, mistura(rgb('8d8478'), rgb('b3aa9c'), 0.5 + n), rocha);
  if (y > 0.094 && n2 > 0.15) c = mistura(c, rgb('dcd8d0'), 0.6);
  const d = Math.min(dAfluente(x, z), dPrincipal(x, z) - CANAL.meiaLargura);
  if (d < 0.0045) c = mistura(rgb('9d8f6d'), c, suave(0.0015, 0.0045, d));
  if (dPrincipal(x, z) < CANAL.meiaLargura * 0.95) c = rgb('8a7a58');
  if (!interno && !(z > 0.12 && dPrincipal(x, z) < 0.03)) c = mistura(c, rgb('b7ab86'), 0.5); // outro lado do divisor
  return c;
}
function malhaTerreno() {
  const { passo, x0, z0, nx, nz } = T.GRADE, m = Malha(), mapa = new Map();
  const dentroMaquete = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) dentroMaquete.push(dentro(T.contorno, x0 + i * passo, z0 + j * passo));
  const v = (i, j) => {
    const k = j * nx + i; if (mapa.has(k)) return mapa.get(k);
    let x = x0 + i * passo, z = z0 + j * passo;
    if (!dentroMaquete[k]) { const q = distLinha(T.contorno, x, z, true); const a = T.contorno[q.i], b = T.contorno[(q.i + 1) % T.contorno.length]; x = lerp(a[0], b[0], q.t); z = lerp(a[1], b[1], q.t); }
    const y = altura(x, z), id = vert(m, [x, y, z], corTerreno(x, z, y)); mapa.set(k, id); return id;
  };
  const usa = (...ks) => ks.filter(k => dentroMaquete[k]).length >= 1;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (usa(a, b, c)) m.idx.push(v(i, j), v(i, j + 1), v(i + 1, j));
    if (usa(b, c, d)) m.idx.push(v(i + 1, j), v(i, j + 1), v(i + 1, j + 1));
  }
  return m;
}

// ---------- corte lateral: camadas do solo ----------
function malhaCorte() {
  const m = Malha(), n = T.contorno.length;
  // profundidade de cada camada abaixo da superfície
  const camadas = [[0, 0.0012, '4f7a34'], [0.0012, 0.0050, '4a2f1d'], [0.0050, 0.0120, '9a6236'], [0.0120, 0.0200, 'b98d5c'], [0.0200, 9, '7d766c']];
  for (let i = 0; i < n; i++) {
    const a = T.contorno[i], b = T.contorno[(i + 1) % n], ha = altura(a[0], a[1]) + 0.0002, hb = altura(b[0], b[1]) + 0.0002;
    for (const [de, ate, hex] of camadas) {
      const y = (h, d) => Math.max(0, h - d);
      const tom = 1 + 0.09 * Math.sin(i * 2.3 + de * 900);
      quad(m, [a[0], y(ha, ate), a[1]], [b[0], y(hb, ate), b[1]], [b[0], y(hb, de), b[1]], [a[0], y(ha, de), a[1]], rgb(hex).map(v => limitar(v * tom, 0, 1)));
    }
    // pedras na camada de rocha
    if (i % 2 === 0) {
      const h = altura(a[0], a[1]) - 0.022;
      if (h > 0.006) esfera(m, [a[0], entre(0.003, h), a[1]], 0.0022, 0.0016, 0.0022, rgb('938a7e'), 3, 5);
    }
    tri(m, [a[0], 0, a[1]], [0, 0, 0], [b[0], 0, b[1]], rgb('5c564e'));
  }
  return m;
}

// ---------- água ----------
const fatorFundura = z => 0.35 + 0.65 * suave(-0.13, -0.04, z); // perto da nascente o rio é mais raso
function baseAgua(x, z) { // altura do leito do rio principal mais perto do ponto
  const q = distLinha(T.principalXZ, x, z, false), a = T.principal[q.i], b = T.principal[Math.min(q.i + 1, T.principal.length - 1)];
  return { y: lerp(a.y, b.y, q.t), d: q.d };
}
const nivelAgua = (x, z, k) => baseAgua(x, z).y + CANAL.niveis[k] * fatorFundura(z);
function malhaRio() {
  const { passo, x0, z0, nx, nz, h } = T.GRADE;
  const molha = new Uint8Array(nx * nz), fila = [];
  const podeMolhar = (i, j) => {
    const x = x0 + i * passo, z = z0 + j * passo;
    const naBacia = dentro(T.divisor, x, z) || baseAgua(x, z).d < 0.022;
    return naBacia && dentro(T.contorno, x, z) && baseAgua(x, z).d < 0.085 && h[j * nx + i] < nivelAgua(x, z, 2);
  };
  // começa no leito e se espalha só pelas áreas baixas ligadas ao rio
  for (const p of T.principal) {
    const i = Math.round((p.x - x0) / passo), j = Math.round((p.z - z0) / passo);
    if (i >= 0 && j >= 0 && i < nx && j < nz && !molha[j * nx + i] && podeMolhar(i, j)) { molha[j * nx + i] = 1; fila.push([i, j]); }
  }
  while (fila.length) {
    const [i, j] = fila.pop();
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nx || b >= nz || molha[b * nx + a] || !podeMolhar(a, b)) continue;
      molha[b * nx + a] = 1; fila.push([a, b]);
    }
  }
  const m = Malha(); m.morfos = [[], []]; const mapa = new Map();
  const novo = (x, z, cor) => {
    const y = [0, 1, 2].map(k => nivelAgua(x, z, k));
    m.morfos[0].push(0, y[1] - y[0], 0); m.morfos[1].push(0, y[2] - y[0], 0);
    return vert(m, [x, y[0], z], cor);
  };
  const azul = (x, z) => mistura(rgb('1f86d8'), rgb('5fb4ea'), suave(0.006, 0.04, baseAgua(x, z).d));
  const v = (i, j) => {
    const k = j * nx + i; if (mapa.has(k)) return mapa.get(k);
    let x = x0 + i * passo, z = z0 + j * passo;
    if (!dentro(T.contorno, x, z)) { const q = distLinha(T.contorno, x, z, true); const a = T.contorno[q.i], b = T.contorno[(q.i + 1) % T.contorno.length]; x = lerp(a[0], b[0], q.t); z = lerp(a[1], b[1], q.t); }
    const id = novo(x, z, azul(x, z)); mapa.set(k, id); return id;
  };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    if (molha[a] || molha[b] || molha[c]) m.idx.push(v(i, j), v(i, j + 1), v(i + 1, j));
    if (molha[b] || molha[c] || molha[d]) m.idx.push(v(i + 1, j), v(i, j + 1), v(i + 1, j + 1));
  }
  // lâmina de água na face da frente, por onde o rio continua
  const z = T.FIM_Z + 0.0004, xc = distLinha(T.principalXZ, T.EXUTORIO[0], T.FIM_Z, false);
  const cx = T.principalXZ[xc.i][0];
  for (let x = cx - 0.0064; x < cx + 0.0064; x += 0.0016) {
    const ids = [[x, 0], [x + 0.0016, 0], [x + 0.0016, 1], [x, 1]].map(([px, topo]) => {
      const id = novo(px, z, rgb('1a6fb8'));
      if (!topo) { m.pos[id * 3 + 1] = altura(px, T.FIM_Z - 0.001) - 0.0006; m.morfos[0][id * 3 + 1] = 0; m.morfos[1][id * 3 + 1] = 0; }
      return id;
    });
    m.idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  return m;
}
const FUNDURA_AFLUENTE = [0.0007, 0.0017, 0.0026], MEIA_AFLUENTE = [0.0019, 0.0033, 0.0043];
function malhaAfluentes() {
  const m = Malha(); m.morfos = [[], []];
  for (const af of T.afluentes) {
    const linhas = af.pts.map((p, i) => {
      const a = af.pts[Math.max(0, i - 1)], b = af.pts[Math.min(af.pts.length - 1, i + 1)];
      let nx = -(b.z - a.z), nz = b.x - a.x; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
      const s = i / (af.pts.length - 1), largura = 0.45 + 0.55 * suave(0, 0.6, s);
      const base = altura(p.x, p.z);
      return [-1, 0, 1].map(lado => {
        const q = k => { const x = p.x + nx * lado * MEIA_AFLUENTE[k] * largura, z = p.z + nz * lado * MEIA_AFLUENTE[k] * largura; return [x, Math.max(base, altura(x, z)) + FUNDURA_AFLUENTE[k] * (lado ? 0.7 : 1), z]; };
        const [q0, q1, q2] = [q(0), q(1), q(2)];
        for (const [alvo, quem] of [[0, q1], [1, q2]]) m.morfos[alvo].push(quem[0] - q0[0], quem[1] - q0[1], quem[2] - q0[2]);
        return vert(m, q0, rgb('2a93e0'));
      });
    });
    for (let i = 1; i < linhas.length; i++) for (let k = 0; k < 2; k++) {
      const a = linhas[i - 1][k], b = linhas[i][k], c = linhas[i][k + 1], d = linhas[i - 1][k + 1];
      m.idx.push(a, b, c, a, c, d);
    }
  }
  return m;
}

// ---------- elementos da paisagem ----------
function malhaDivisor() {
  const m = Malha(), linha = T.reamostrar(T.divisor.concat([T.divisor[0]]), 0.0014);
  for (let i = 0; i + 5 < linha.length; i += 9) {
    const trecho = linha.slice(i, i + 6);
    if (trecho.some(([x, z]) => dPrincipal(x, z) < CANAL.meiaLargura + 0.004)) continue; // abertura no exutório
    fita(m, trecho, 0.0034, 0.0022, rgb('ffd21f'));
  }
  return m;
}
function livre(x, z) {
  if (!dentro(T.contorno, x, z) || distLinha(T.contorno, x, z, true).d < 0.004) return false;
  if (dDivisor(x, z) < 0.0045 || noSolo(x, z, 1.25) || noCultivo(x, z, 0.004)) return false;
  if (CASAS.some(([cx, cz]) => Math.hypot(x - cx, z - cz) < 0.0085)) return false;
  if (distLinha(ESTRADA, x, z, false).d < 0.0055) return false;
  return dPrincipal(x, z) > CANAL.meiaLargura + 0.0025 && dAfluente(x, z) > 0.0042;
}
function arvores() {
  const floresta = Malha(), ciliar = Malha(), campo = Malha();
  const postas = [];
  const longe = (x, z, d) => postas.every(([a, b]) => (a - x) ** 2 + (b - z) ** 2 > d * d);
  // mata ciliar: acompanha as margens e as nascentes
  const copa = (m, x, z, r, hex) => { const y = altura(x, z); esfera(m, [x, y + r * 0.95, z], r, r * 1.05, r, rgb(hex), 3, 5, 0.28); postas.push([x, z]); };
  const linhas = [{ xz: T.principalXZ, de: CANAL.meiaLargura + 0.0045, ate: CANAL.meiaLargura + 0.0095 }, ...T.afluentes.map(a => ({ xz: a.xz, de: 0.0052, ate: 0.0085 }))];
  for (const l of linhas) for (let i = 0; i < l.xz.length; i++) for (const lado of [-1, 1]) for (let t = 0; t < 2; t++) {
    const a = l.xz[Math.max(0, i - 1)], b = l.xz[Math.min(l.xz.length - 1, i + 1)];
    let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const n = Math.hypot(nx, nz) || 1; const d = entre(l.de, l.ate) * lado;
    const x = l.xz[i][0] + nx / n * d + entre(-0.001, 0.001), z = l.xz[i][1] + nz / n * d + entre(-0.001, 0.001);
    if (livre(x, z) && longe(x, z, 0.0036)) copa(ciliar, x, z, entre(0.0023, 0.0033), sorte() < 0.5 ? '2f8a35' : '49a03c');
  }
  let nf = 0, nc = 0;
  for (let t = 0; t < 30000 && (nf < 620 || nc < 150); t++) {
    const x = entre(-0.16, 0.16), z = entre(-0.215, 0.172);
    if (!livre(x, z)) continue;
    const y = altura(x, z); if (y > 0.09) continue;
    if (dPrincipal(x, z) < 0.04 && z > 0.035) { if (sorte() > 0.08) continue; }
    const direita = ladoDireito(x, z);
    if (direita && nf < 620 && longe(x, z, 0.0048)) {
      cone(floresta, [x, y - 0.0004, z], entre(0.0024, 0.0034), entre(0.0075, 0.0115), rgb(sorte() < 0.5 ? '1f4a25' : '2b5a2a'));
      postas.push([x, z]); nf++;
    } else if (!direita && nc < 150 && longe(x, z, 0.0062)) {
      if (sorte() < 0.5) cone(campo, [x, y - 0.0004, z], 0.0023, entre(0.006, 0.009), rgb('356a2c'));
      else { esfera(campo, [x, y + 0.002, z], 0.0024, 0.0023, 0.0024, rgb('5f8f38'), 3, 5, 0.25); }
      postas.push([x, z]); nc++;
    }
  }
  return { floresta, ciliar, campo };
}
// superfície colorida apoiada no relevo, em grade
function manto(m, cx, cz, lx, lz, giro, n, acima, corDe, filtro) {
  const c = Math.cos(giro), s = Math.sin(giro);
  const P = (i, j) => { const a = (i / n - 0.5) * lx, b = (j / n - 0.5) * lz; return ponto3(cx + a * c + b * s, cz - a * s + b * c, acima); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const [a, b, d, e] = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)];
    if (!filtro || filtro((a[0] + d[0]) / 2, (a[2] + d[2]) / 2)) quad(m, a, b, d, e, corDe(i, j));
  }
}
function malhaCultivo() {
  const m = Malha();
  manto(m, CULTIVO.x, CULTIVO.z, CULTIVO.lx, CULTIVO.lz, CULTIVO.giro, 24, 0.0006, (i, j) => rgb(j < 12 ? (i % 3 === 0 ? 'a8832f' : 'd9b44a') : (i % 3 === 0 ? '6a5a2c' : '86ad36')));
  return m;
}
function malhaSolo() {
  const m = Malha();
  manto(m, SOLO.x, SOLO.z, SOLO.rx * 2.4, SOLO.rz * 2.4, 0, 30, 0.0008, (i, j) => rgb((i + (j >> 2)) % 6 === 0 ? '8e3f1f' : (ruido(i * 0.01, j * 0.013) > 0 ? 'c26a35' : 'ad5a2c')), (x, z) => noSolo(x, z));
  return m;
}
function malhaEstrada() { const m = Malha(); fita(m, ESTRADA, 0.0062, 0.0011, rgb('9c958a')); fita(m, ESTRADA, 0.0007, 0.0017, rgb('efe9da')); return m; }
function malhaCasas() {
  const m = Malha();
  CASAS.forEach(([x, z], i) => {
    const y = Math.min(altura(x - 0.004, z), altura(x + 0.004, z)), g = [0.2, -0.4, 0.5, -0.1, 0.3, -0.5][i];
    caixa(m, x, y + 0.0032, z, 0.0088, 0.0076, 0.0068, g, rgb('f2e8d5'));
    const c = Math.cos(g), s = Math.sin(g);
    const P = (a, b, d) => [x + a * c + d * s, y + b, z - a * s + d * c];
    const t = rgb(i % 2 ? 'a93a26' : 'c4532f');
    quad(m, P(-0.0052, 0.0068, 0.0042), P(0.0052, 0.0068, 0.0042), P(0.0052, 0.0108, 0), P(-0.0052, 0.0108, 0), t);
    quad(m, P(0.0052, 0.0068, -0.0042), P(-0.0052, 0.0068, -0.0042), P(-0.0052, 0.0108, 0), P(0.0052, 0.0108, 0), t.map(v => v * 0.8));
    tri(m, P(0.0044, 0.0069, 0.0034), P(0.0044, 0.0069, -0.0034), P(0.0044, 0.0105, 0), rgb('d9cdb8'));
    tri(m, P(-0.0044, 0.0069, -0.0034), P(-0.0044, 0.0069, 0.0034), P(-0.0044, 0.0105, 0), rgb('d9cdb8'));
    caixa(m, ...P(0, 0.0024, 0.0035), 0.002, 0.0042, 0.0004, g, rgb('6b4326'));
  });
  return m;
}
const nascentes = [T.principal[0], ...T.afluentes.map(a => a.pts[0])];
function malhaNascentes() {
  const m = Malha();
  for (const p of nascentes) { const y = altura(p.x, p.z); esfera(m, [p.x, y + 0.0012, p.z], 0.0032, 0.0016, 0.0032, rgb('8fe3ff'), 4, 8); }
  return m;
}
// seta plana apontando para +x, centrada na origem
function setaPlana(comp, larg, cor) {
  const m = Malha(), h = comp / 2, w = larg / 2;
  quad(m, [-h, 0, -w * 0.4], [-h, 0, w * 0.4], [0.05 * comp, 0, w * 0.4], [0.05 * comp, 0, -w * 0.4], cor);
  tri(m, [0.02 * comp, 0, -w], [0.02 * comp, 0, w], [h, 0, 0], cor);
  return m;
}
function malhaNuvem(raio) {
  const m = Malha();
  [[0, 0, 0, 1], [-0.9, -0.15, 0.1, 0.72], [0.95, -0.12, -0.05, 0.76], [0.35, 0.3, 0.25, 0.66], [-0.4, 0.22, -0.3, 0.62], [1.55, -0.28, 0.1, 0.45], [-1.5, -0.3, -0.05, 0.45]]
    .forEach(([x, y, z, r]) => esfera(m, [x * raio, y * raio, z * raio], r * raio, r * raio * 0.72, r * raio * 0.82, rgb('f4f6f9'), 9, 14, 0.2));
  m.liso = true;
  return m;
}
function malhaGota() { const m = Malha(); cone(m, [0, 0, 0], 0.00085, 0.0095, rgb('3d9be0'), 4); return m; }
function malhaSetaSaida() {
  const m = Malha(), y = altura(T.principalXZ[T.principalXZ.length - 1][0], T.FIM_Z - 0.002) + 0.011;
  const x = T.principalXZ[T.principalXZ.length - 1][0];
  caixa(m, x, y, T.FIM_Z + 0.010, 0.006, 0.0024, 0.022, 0, rgb('0d5fb3'));
  const z = T.FIM_Z + 0.021;
  for (const dy of [0.0014, -0.0014]) tri(m, [x - 0.009, y + dy, z], [x, y + dy, z + 0.016], [x + 0.009, y + dy, z], rgb('0d5fb3'));
  return m;
}

// ---------- dados que o programa usa (vão dentro do GLB) ----------
function dadosDaBacia() {
  const p3 = l => l.map(p => [r5(p.x), r5(p.y), r5(p.z)]);
  const principal = T.principal.map(p => [r5(p.x), r5(baseAgua(p.x, p.z).y), r5(p.z), r5(fatorFundura(p.z))]);
  const afl = T.afluentes.map(a => ({ confluencia: a.confluencia, pontos: a.pts.map(p => ponto3(p.x, p.z)) }));
  const superficie = lista => lista.map(([x, z]) => ponto3(x, z, 0.0022));

  const dentroC = caminhoAteSaida(-0.087, -0.083);
  // gota de fora: nasce logo depois da crista, do outro lado
  const alvo = T.divisor.reduce((m, p) => Math.hypot(p[0] + 0.115, p[1] + 0.072) < Math.hypot(m[0] + 0.115, m[1] + 0.072) ? p : m);
  let fora = null;
  for (let d = 0.004; d < 0.016 && !fora; d += 0.001) {
    const l = Math.hypot(alvo[0], alvo[1] + 0.01), x = alvo[0] + alvo[0] / l * d, z = alvo[1] + (alvo[1] + 0.01) / l * d;
    if (!dentro(T.divisor, x, z) && dentro(T.contorno, x, z)) { const c = descer(x, z); if (c.fim === 'borda' && c.pontos.length > 3) fora = c; }
  }
  if (!dentroC || !fora) throw new Error('Não consegui montar o percurso das gotas.');

  const escoamento = [];
  for (let t = 0; t < 4000 && escoamento.length < 70; t++) {
    const x = entre(-0.11, 0.11), z = entre(-0.16, 0.09);
    if (!dentro(T.divisor, x, z) || dDivisor(x, z) < 0.008 || Math.min(dAfluente(x, z), dPrincipal(x, z)) < 0.016) continue;
    const c = descer(x, z);
    if (c.fim === 'canal' && c.pontos.length >= 5) escoamento.push(superficie(c.pontos));
  }
  const infiltracao = [];
  for (let t = 0; t < 2000 && infiltracao.length < 60; t++) {
    const x = entre(-0.11, 0.11), z = entre(-0.16, 0.0);
    if (dentro(T.divisor, x, z) && Math.min(dAfluente(x, z), dPrincipal(x, z)) > 0.008) infiltracao.push(ponto3(x, z, 0.002));
  }
  const faces = [];
  T.contorno.forEach(([x, z], i) => { const h = altura(x, z); if (i % 3 === 0 && h > 0.024) { const l = Math.hypot(x, z) || 1; faces.push([r5(x + x / l * 0.0012), r5(h - 0.002), r5(z + z / l * 0.0012)]); } });

  const setasEncosta = [[-0.075, -0.096], [-0.040, -0.122], [0.030, -0.130], [0.064, -0.090], [-0.080, -0.068], [0.040, -0.072], [0.078, -0.040], [-0.056, -0.040],
    [-0.096, -0.020], [0.060, -0.010], [-0.070, 0.014], [0.080, 0.030], [-0.068, 0.058], [0.040, 0.045]]
    .filter(([x, z]) => dentro(T.divisor, x, z))
    .map(([x, z]) => { const e = 0.004, gx = altura(x + e, z) - altura(x - e, z), gz = altura(x, z + e) - altura(x, z - e); return { p: ponto3(x, z, 0.012), q: ponto3(x - gx / Math.hypot(gx, gz) * 0.011, z - gz / Math.hypot(gx, gz) * 0.011, 0.012) }; });

  // corte transversal na planície
  const zc = 0.082, perfilCorte = [];
  for (let x = -0.085; x <= 0.0951; x += 0.0015) if (dentro(T.contorno, x, zc)) perfilCorte.push([r5(x), r5(altura(x, zc)), r5(baseAgua(x, zc).y), r5(baseAgua(x, zc).d)]);

  const meio = (l, s) => l[Math.round((l.length - 1) * s)];
  const A = T.afluentes;
  const iDiv = T.divisor.reduce((m, p, i) => Math.hypot(p[0] - 0.112, p[1] + 0.045) < Math.hypot(T.divisor[m][0] - 0.112, T.divisor[m][1] + 0.045) ? i : m, 0);
  const conf = T.principal[A[3].confluencia];
  const ciliar = T.principal[Math.round(T.principal.length * 0.40)];
  const rotulos = {
    nascente: ponto3(A[1].pts[0].x, A[1].pts[0].z, 0.006),
    afluente: ponto3(meio(A[2].pts, 0.4).x, meio(A[2].pts, 0.4).z, 0.007),
    confluencia: ponto3(conf.x, conf.z, 0.008),
    principal: ponto3(T.EXUTORIO[0] - 0.008, 0.060, 0.010),
    divisor: ponto3(T.divisor[iDiv][0], T.divisor[iDiv][1], 0.006),
    mataciliar: ponto3(ciliar.x + 0.012, ciliar.z, 0.010),
    exutorio: ponto3(T.EXUTORIO[0], T.EXUTORIO[1], 0.010),
    cultivo: ponto3(CULTIVO.x - 0.004, CULTIVO.z, 0.007),
    casas: ponto3(0.066, 0.088, 0.018),
    estrada: ponto3(0.100, 0.053, 0.006),
    soloexposto: ponto3(SOLO.x, SOLO.z, 0.008),
  };
  return {
    versao: 1, canal: CANAL, exutorio: ponto3(T.EXUTORIO[0], T.EXUTORIO[1], 0.004),
    divisor: superficie(T.divisor), principal, afluentes: afl, rotulos,
    gotaDentro: { encosta: superficie(dentroC.encosta), afluente: dentroC.afluente.map(([x, z]) => ponto3(x, z, 0.004)), principal: dentroC.principal.map(([x, z]) => ponto3(x, z, 0.008)) },
    gotaFora: superficie(fora.pontos),
    escoamento, infiltracao, faces, setasEncosta,
    corte: { z: zc, perfil: perfilCorte, fator: r5(fatorFundura(zc)) },
    nuvens: [[-0.055, 0.170, -0.118, 0.020], [0.040, 0.180, -0.132, 0.023], [0.012, 0.162, -0.062, 0.017]],
  };
}

// ---------- escritor de GLB ----------
function escreverGLB(arquivo, dados) {
  const json = { asset: { version: '2.0', generator: 'gerar-bacia.js (Prof. Michel Souza, com Claude)' }, scene: 0, scenes: [{ name: 'Bacia hidrográfica fictícia', nodes: [], extras: dados }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [], animations: [] };
  const pedacos = []; let tam = 0;
  const vista = (arr, alvo) => {
    const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
    json.bufferViews.push(Object.assign({ buffer: 0, byteOffset: tam, byteLength: b.length }, alvo ? { target: alvo } : {}));
    pedacos.push(b); tam += b.length; const r = (4 - tam % 4) % 4; if (r) { pedacos.push(Buffer.alloc(r)); tam += r; }
    return json.bufferViews.length - 1;
  };
  const acessor = (arr, tipo, alvo, comLimites) => {
    const n = { SCALAR: 1, VEC3: 3, VEC4: 4 }[tipo];
    const a = { bufferView: vista(arr, alvo), componentType: arr instanceof Uint32Array ? 5125 : arr instanceof Uint16Array ? 5123 : arr instanceof Uint8Array ? 5121 : 5126, count: arr.length / n, type: tipo };
    if (comLimites) {
      a.min = Array(n).fill(Infinity); a.max = Array(n).fill(-Infinity);
      for (let i = 0; i < arr.length; i++) { a.min[i % n] = Math.min(a.min[i % n], arr[i]); a.max[i % n] = Math.max(a.max[i % n], arr[i]); }
    }
    json.accessors.push(a); return json.accessors.length - 1;
  };
  const material = (nome, opc = {}) => {
    let i = json.materials.findIndex(m => m.name === nome); if (i >= 0) return i;
    const m = { name: nome, doubleSided: true, pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, opc.alfa ?? 1], metallicFactor: 0, roughnessFactor: opc.aspereza ?? 0.95 } };
    if (opc.alfa) m.alphaMode = 'BLEND';
    if (opc.brilho) m.emissiveFactor = opc.brilho;
    json.materials.push(m); return json.materials.length - 1;
  };
  let triangulos = 0;
  const malha = (nome, m, mat) => {
    const pos = new Float32Array(m.pos), nor = new Float32Array(pos.length);
    for (let t = 0; t < m.idx.length; t += 3) {
      const [a, b, c] = [m.idx[t] * 3, m.idx[t + 1] * 3, m.idx[t + 2] * 3];
      const u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const i of [a, b, c]) for (let k = 0; k < 3; k++) nor[i + k] += n[k];
    }
    if (m.liso) { // sombreado suave: vértices no mesmo lugar dividem a mesma direção
      const soma = new Map(), chave = i => [0, 1, 2].map(k => Math.round(pos[i + k] * 1e5)).join();
      for (let i = 0; i < nor.length; i += 3) { const s = soma.get(chave(i)) ?? [0, 0, 0]; for (let k = 0; k < 3; k++) s[k] += nor[i + k]; soma.set(chave(i), s); }
      for (let i = 0; i < nor.length; i += 3) nor.set(soma.get(chave(i)), i);
    }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]); if (l > 0) { nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } else nor[i + 1] = 1; }
    // cores em 8 bits, convertidas para o espaço linear que o glTF pede
    const cor = new Uint16Array(m.cor.length / 3 * 4);
    for (let i = 0, j = 0; i < m.cor.length; i += 3, j += 4) { for (let k = 0; k < 3; k++) cor[j + k] = Math.round(Math.pow(limitar(m.cor[i + k], 0, 1), 2.2) * 65535); cor[j + 3] = 65535; }
    const prim = { attributes: { POSITION: acessor(pos, 'VEC3', 34962, true), NORMAL: acessor(nor, 'VEC3', 34962) }, indices: acessor(m.idx.length && m.pos.length / 3 < 65535 ? new Uint16Array(m.idx) : new Uint32Array(m.idx), 'SCALAR', 34963), material: mat };
    const c = acessor(cor, 'VEC4', 34962); json.accessors[c].normalized = true; prim.attributes.COLOR_0 = c;
    const def = { name: nome, primitives: [prim] };
    if (m.morfos) {
      prim.targets = m.morfos.map(d => ({ POSITION: acessor(new Float32Array(d), 'VEC3', 34962, true) }));
      def.weights = [0, 0]; def.extras = { targetNames: ['elevado', 'extravasado'] };
    }
    triangulos += m.idx.length / 3;
    json.meshes.push(def); return json.meshes.length - 1;
  };
  const no = (nome, props = {}, pai) => {
    json.nodes.push(Object.assign({ name: nome }, props)); const i = json.nodes.length - 1;
    if (pai === undefined) json.scenes[0].nodes.push(i); else (json.nodes[pai].children ??= []).push(i);
    return i;
  };
  const terra = material('Terreno');
  const solido = (nome, m, mat = terra, pai) => no(nome, { mesh: malha(nome, m, mat) }, pai);

  solido('Terreno', malhaTerreno());
  solido('Corte_do_solo', malhaCorte());
  const agua = material('Agua', { alfa: 0.9, aspereza: 0.35 });
  const nRio = solido('Agua_Rio_Principal', malhaRio(), agua);
  const nAfl = solido('Agua_Afluentes', malhaAfluentes(), agua);
  solido('Divisor_de_aguas', malhaDivisor(), material('Divisor', { brilho: [0.35, 0.26, 0] }));
  const av = arvores();
  solido('Vegetacao_Floresta', av.floresta); solido('Vegetacao_Campo', av.campo); solido('Mata_Ciliar', av.ciliar);
  solido('Cultivo', malhaCultivo()); solido('Solo_Exposto', malhaSolo()); solido('Estrada', malhaEstrada());
  solido('Casas', malhaCasas()); solido('Nascentes', malhaNascentes());
  solido('Seta_de_Saida', malhaSetaSaida());

  // setas nos canais (apontam para jusante)
  const mSeta = malha('Seta_Canal', setaPlana(0.011, 0.0062, rgb('ffffff')), material('Seta_Canal', { brilho: [0.5, 0.5, 0.5] }));
  const gSetas = no('Setas_Canais');
  const rumo = (a, b) => { const g = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); return [0, Math.sin(g / 2), 0, Math.cos(g / 2)]; };
  for (let i = 10, n = 0; i < dados.principal.length - 3; i += 11, n++) {
    const a = dados.principal[i], b = dados.principal[i + 2];
    no('Seta_Rio_' + n, { mesh: mSeta, translation: [a[0], a[1] + CANAL.niveis[0] * a[3] + 0.0016, a[2]], rotation: rumo(a, b) }, gSetas);
  }
  dados.afluentes.forEach((af, k) => {
    const i = Math.round(af.pontos.length * 0.45), a = af.pontos[i], b = af.pontos[i + 2];
    no('Seta_Afluente_' + k, { mesh: mSeta, translation: [a[0], a[1] + 0.0032, a[2]], rotation: rumo(a, b), scale: [0.75, 1, 0.75] }, gSetas);
  });
  const mEnc = malha('Seta_Encosta', setaPlana(0.015, 0.008, rgb('bfeaff')), material('Seta_Encosta', { brilho: [0.2, 0.35, 0.45] }));
  const gEnc = no('Setas_Encosta', { scale: [0, 0, 0] });
  // o grupo fica na origem; cada seta é inclinada conforme a descida
  dados.setasEncosta.forEach((s, i) => {
    const d = s.q.map((v, k) => v - s.p[k]), h = Math.hypot(d[0], d[2]);
    const gy = Math.atan2(-d[2], d[0]), gz = Math.atan2(d[1], h);
    const [sy, cy, sz, cz] = [Math.sin(gy / 2), Math.cos(gy / 2), Math.sin(gz / 2), Math.cos(gz / 2)];
    no('Seta_Encosta_' + i, { mesh: mEnc, translation: s.p, rotation: [sy * sz, sy * cz, cy * sz, cy * cz] }, gEnc);
  });

  const nuvem = material('Nuvem', { alfa: 0.88 });
  const gNuvens = no('Nuvens', { scale: [0, 0, 0] });
  dados.nuvens.forEach((n, i) => no('Nuvem_' + i, { mesh: malha('Nuvem_' + i, malhaNuvem(n[3]), nuvem), translation: n.slice(0, 3) }, gNuvens));
  const mGota = malha('Gota_de_chuva', malhaGota(), material('Chuva', { alfa: 0.8, brilho: [0.1, 0.3, 0.5] }));
  const gChuva = no('Chuva', { scale: [0, 0, 0] });
  for (let i = 0; i < 90; i++) {
    const n = dados.nuvens[i % 3];
    no('Gota_' + i, { mesh: mGota, translation: [r5(n[0] + entre(-1.5, 1.5) * n[3]), r5(entre(0.095, n[1] - 0.02)), r5(n[2] + entre(-0.8, 0.8) * n[3])] }, gChuva);
  }
  const gRot = no('Rotulos');
  for (const [id, p] of Object.entries(dados.rotulos)) no('Rotulo_' + id, { translation: p, extras: { id } }, gRot);

  // animação de demonstração (para visualizadores de GLB): chuva, atraso do rio, cheia e baixa
  const chaves = (tempos, valores, tipo) => ({ input: acessor(new Float32Array(tempos), 'SCALAR', undefined, true), output: acessor(new Float32Array(valores), tipo), interpolation: 'LINEAR' });
  const anim = { name: 'Chuva_e_cheia', samplers: [], channels: [] };
  const canal = (n, caminho, s) => { anim.samplers.push(s); anim.channels.push({ sampler: anim.samplers.length - 1, target: { node: n, path: caminho } }); };
  const escala = (n, t, v) => canal(n, 'scale', chaves(t, v.flatMap(x => [x, x, x]), 'VEC3'));
  escala(gNuvens, [0, 2, 20, 22, 40], [0, 1, 1, 0, 0]);
  escala(gChuva, [0, 3, 4, 19, 20, 40], [0, 0, 1, 1, 0, 0]);
  escala(gEnc, [0, 6, 7, 25, 26, 40], [0, 0, 1, 1, 0, 0]);
  // pesos: [elevado, extravasado] em cada instante
  canal(nAfl, 'weights', chaves([0, 7, 13, 18, 24, 32, 40], [0, 0, 0, 0, 1, 0, 0, 1, 0, .6, 1, 0, .3, 0, 0, 0], 'SCALAR'));
  canal(nRio, 'weights', chaves([0, 10, 18, 25, 30, 36, 40], [0, 0, 0, 0, 1, 0, 0, 1, 1, 0, .3, 0, 0, 0], 'SCALAR'));
  json.animations.push(anim);

  json.buffers.push({ byteLength: tam });
  const alinhar = (b, c) => { const r = (4 - b.length % 4) % 4; return r ? Buffer.concat([b, Buffer.alloc(r, c)]) : b; };
  const j = alinhar(Buffer.from(JSON.stringify(json)), 0x20), bin = Buffer.concat(pedacos);
  const cab = Buffer.alloc(12); cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(28 + j.length + bin.length, 8);
  const ch = (n, tipo) => { const b = Buffer.alloc(8); b.writeUInt32LE(n, 0); b.writeUInt32LE(tipo, 4); return b; };
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, Buffer.concat([cab, ch(j.length, 0x4e4f534a), j, ch(bin.length, 0x004e4942), bin]));
  console.log(`GLB: ${arquivo}\n  ${(fs.statSync(arquivo).size / 1048576).toFixed(2)} MB, ${Math.round(triangulos)} triângulos de malhas únicas, ${json.nodes.length} peças`);
}

escreverGLB(path.join(__dirname, '..', 'modelo', 'bacia.glb'), dadosDaBacia());
