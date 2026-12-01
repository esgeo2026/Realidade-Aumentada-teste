// Desenhos em estilo de arte urbana, todos feitos por código: spray, estêncil, grafite e lambe-lambe.
import { POPULACAO, FONTE_BARRAS, REGIOES, ANOS_CURVAS, FONTE_CURVAS } from './conteudo.js';

export const TINTA = '#121014';
export const LETRA = '900 {t}px "Arial Black", Impact, system-ui, sans-serif';
const letra = t => LETRA.replace('{t}', t);
const normal = (t, peso = 700) => `${peso} ${t}px system-ui, Arial, sans-serif`;

export function sorteador(semente = 7) { let s = semente; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function tela(w, h, desenhar) { const c = document.createElement('canvas'); c.width = w; c.height = h; desenhar?.(c.getContext('2d'), w, h); return c; }

// nuvem de tinta de spray
export function spray(g, x, y, r, cor, forca = 0.75, r_ = sorteador(Math.round(x * 7 + y * 13) + 3)) {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, cor + 'ff'); grad.addColorStop(0.62, cor + 'cc'); grad.addColorStop(1, cor + '00');
  g.save(); g.globalAlpha = forca; g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = cor; g.globalAlpha = forca * 0.8;
  for (let i = 0; i < r * 0.7; i++) { const a = r_() * 7, d = r * (0.75 + r_() * 0.55); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.6 + r_() * 1.8, 0, 7); g.fill(); }
  g.restore();
}
export function escorrido(g, x, y, comp, cor, larg = 4) {
  g.fillStyle = cor; g.fillRect(x - larg / 2, y, larg, comp); g.beginPath(); g.arc(x, y + comp, larg * 0.75, 0, 7); g.fill();
}
export function concreto(g, w, h, cor = '#c9c4bb', semente = 5) {
  const r = sorteador(semente); g.fillStyle = cor; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 110; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,30,30,.10)' : 'rgba(255,255,255,.16)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
}
// texto de estêncil: contorno grosso e leve deslocamento de tinta
export function estencil(g, texto, x, y, t, cor = '#fff', contorno = TINTA, alinhar = 'left') {
  g.font = letra(t); g.textAlign = alinhar; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.lineWidth = Math.max(4, t * 0.22); g.strokeStyle = contorno; g.strokeText(texto, x + t * 0.05, y + t * 0.07);
  g.strokeText(texto, x, y); g.fillStyle = cor; g.fillText(texto, x, y);
}
export function placa(texto, { fundo = '#ffd400', tinta = TINTA, w = 320, h = 88, t = 40 } = {}) {
  return tela(w, h, g => {
    g.translate(w / 2, h / 2); g.rotate(-0.012); g.translate(-w / 2, -h / 2);
    g.fillStyle = TINTA; g.fillRect(10, 12, w - 16, h - 16);
    g.fillStyle = fundo; g.fillRect(4, 4, w - 18, h - 18); g.lineWidth = 4; g.strokeStyle = TINTA; g.strokeRect(4, 4, w - 18, h - 18);
    g.fillStyle = 'rgba(235,225,190,.85)'; g.fillRect(0, 0, 34, 14); g.fillRect(w - 46, h - 18, 34, 14);
    let f = t; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = tinta;
    do { g.font = letra(f); f -= 2; } while (g.measureText(texto).width > w - 40 && f > 12);
    g.fillText(texto, w / 2 - 5, h / 2 - 4);
  });
}

// fachada: a faixa de cima (v alto) é lisa e serve de telhado
export function fachada(base, destaque, semente, precaria = false) {
  return tela(128, 160, (g, w) => {
    const r = sorteador(semente);
    concreto(g, w, 160, base, semente);
    g.fillStyle = precaria ? '#8a8f94' : destaque; g.fillRect(0, 0, w, 32);
    if (precaria) { g.strokeStyle = 'rgba(0,0,0,.35)'; for (let x = 6; x < w; x += 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 32); g.stroke(); } }
    if (precaria) { g.strokeStyle = 'rgba(70,25,10,.55)'; g.lineWidth = 2; for (let y = 44; y < 160; y += 13) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y % 26 ? 10 : 24); x < w; x += 30) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 13); g.stroke(); } } }
    else spray(g, 20 + r() * 90, 105 + r() * 40, 26 + r() * 18, destaque, 0.85);
    g.lineWidth = 4; g.strokeStyle = TINTA;
    for (let l = 0; l < 3; l++) for (let c = 0; c < 3; c++) {
      if (precaria && r() < 0.45) continue;
      const x = 12 + c * 40, y = 44 + l * 36;
      g.fillStyle = precaria ? '#2c2a30' : r() < 0.28 ? '#ffe45e' : '#7fe3ff';
      g.fillRect(x, y, 24, 22); g.strokeRect(x, y, 24, 22);
    }
    if (!precaria && r() < 0.6) escorrido(g, 20 + r() * 90, 34, 20 + r() * 40, destaque, 5);
    g.strokeStyle = TINTA; g.lineWidth = 6; g.strokeRect(0, 0, w, 160); g.beginPath(); g.moveTo(0, 32); g.lineTo(w, 32); g.stroke();
  });
}

// ---------- painel: barras de população (cena 1) ----------
export function desenharBarras(g, { ano, modo, linha50 }) {
  const W = g.canvas.width, H = g.canvas.height;
  concreto(g, W, H, '#2b2830', 11);
  spray(g, 90, 70, 130, '#ff2e88', 0.35); spray(g, W - 60, H - 120, 170, '#00d0d9', 0.28);
  estencil(g, modo === 'milhoes' ? 'BRASIL EM MILHÕES' : 'BRASIL EM %', 26, 40, 38, '#ffd400');
  const d = POPULACAO[ano], valores = modo === 'milhoes' ? [d?.urbana, d?.rural] : [d?.pu, d ? 100 - d.pu : null];
  const max = modo === 'milhoes' ? 180 : 100, base = H - 150, topo = 110;
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; g.fillStyle = '#fff'; g.font = normal(24); g.textAlign = 'right'; g.textBaseline = 'middle';
  for (let k = 0; k <= 4; k++) { const v = max * k / 4, y = base - (base - topo) * k / 4; g.beginPath(); g.moveTo(80, y); g.lineTo(W - 30, y); g.stroke(); g.fillText(Math.round(v), 70, y); }
  [['URBANA', '#ff2e88', 150], ['RURAL', '#8ee000', 430]].forEach(([nome, cor, x], i) => {
    const v = valores[i]; if (v === null || v === undefined) return;
    const alt = (base - topo) * v / max;
    g.fillStyle = TINTA; g.fillRect(x + 10, base - alt + 8, 150, alt);
    g.fillStyle = cor; g.fillRect(x, base - alt, 150, alt); g.lineWidth = 6; g.strokeStyle = TINTA; g.strokeRect(x, base - alt, 150, alt);
    spray(g, x + 40, base - alt + 22, 30, '#ffffff', 0.35);
    estencil(g, modo === 'milhoes' ? `${v} mi` : `${v}%`, x + 75, base - alt - 28, 40, '#fff', TINTA, 'center');
    estencil(g, nome, x + 75, base + 34, 30, cor, TINTA, 'center');
  });
  if (linha50 && modo === 'porcento') {
    const y = base - (base - topo) / 2;
    g.setLineDash([18, 12]); g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(80, y); g.lineTo(W - 30, y); g.stroke(); g.setLineDash([]);
    estencil(g, '50%', W - 34, y - 24, 30, '#fff', TINTA, 'right');
  }
  estencil(g, `CENSO DE ${ano}`, W / 2, H - 70, 36, '#00d0d9', TINTA, 'center');
  g.fillStyle = '#fff'; g.font = normal(19, 500); g.textAlign = 'center'; g.fillText('Dado histórico. Fonte: ' + FONTE_BARRAS, W / 2, H - 24, W - 20);
}

// ---------- painel: mapa das regiões e curvas (cena 3) ----------
const J = { litoralN: [-46, -1.1], toBa: [-46.1, -12.9], baGo: [-46, -15.2], msPr: [-53, -22.5] };
export const CONTORNO = [[-51.5, 4.3], [-50, 1.7], [-48.4, -1], [-44.4, -2.4], [-41.5, -2.9], [-38.5, -3.7], [-35.3, -5.2], [-34.8, -7.2], [-35.3, -9.3], [-37, -11], [-38.5, -13], [-39, -15], [-39.7, -18.2], [-40.3, -20.4], [-42, -22.9], [-44.7, -23.3], [-48, -25.4], [-48.6, -27.8], [-50, -29.6], [-52.2, -32.2], [-53.4, -33.7], [-57.6, -30.2], [-55.9, -28.2], [-53.8, -27.2], [-54.6, -25.6], [-54.3, -24.1], [-55.8, -22.3], [-57.9, -22.1], [-57.6, -18.2], [-60.1, -16.3], [-60.4, -13.7], [-65.3, -10.9], [-68.8, -11], [-70.6, -11], [-72.3, -9.9], [-73.8, -7.3], [-72.9, -5.2], [-69.9, -4.3], [-69.4, -1.1], [-69.9, 1.7], [-66.9, 1.9], [-63.9, 2.2], [-64.7, 4.2], [-60.7, 5.2], [-59.9, 3.9], [-58.8, 1.4], [-56, 1.9], [-54.2, 2.2], [-52.9, 2.2]];
const N_NE = [J.litoralN, [-46.4, -2.6], [-47.6, -5.4], [-45.9, -10.3], J.toBa];
const N_CO = [J.toBa, [-48.3, -13.2], [-50.7, -12.8], [-50.2, -9.8], [-56.8, -9.3], [-58.2, -7.4], [-58.4, -8.8], [-61.5, -8.8], [-59.9, -11.4], CONTORNO[30]];
const NE_SE = [CONTORNO[12], [-40.6, -15.8], [-43, -14.7], J.baGo];
const CO_SE = [J.baGo, [-47.3, -16.1], [-47.5, -18.1], [-50.9, -19.6], [-51, -20.1], J.msPr];
const SE_S = [J.msPr, [-49.9, -23.1], CONTORNO[16]];
const volta = a => [...a].reverse();
export const POLIGONOS = {
  no: [...N_NE, ...N_CO.slice(1), ...CONTORNO.slice(31), ...CONTORNO.slice(0, 3)],
  ne: [J.litoralN, ...CONTORNO.slice(3, 13), ...NE_SE.slice(1), J.toBa, ...volta(N_NE).slice(1, -1)],
  se: [...CONTORNO.slice(12, 17), ...volta(SE_S).slice(1), ...volta(CO_SE).slice(1), ...volta(NE_SE).slice(1)],
  su: [...CONTORNO.slice(16, 26), J.msPr, ...SE_S.slice(1)],
  co: [J.toBa, ...CO_SE, ...CONTORNO.slice(25, 31), ...volta(N_CO).slice(1)],
};
const CENTRO_ROTULO = { no: [-62, -3.5], ne: [-42, -8], co: [-57, -13.4], se: [-43, -21.2], su: [-52.5, -28] };
const BRASILIA = [-47.9, -15.8];
const RODOVIAS = [[BRASILIA, [-48.2, -7], [-48.5, -1.5]], [BRASILIA, [-48.3, -19], [-46.6, -23.4]], [BRASILIA, [-43.9, -19.9]], [BRASILIA, [-56, -15.6], [-63.8, -9]], [BRASILIA, [-43, -13], [-38.6, -12.9]]];
export const MAPA = { x: 150, y: 70, w: 440, h: 420 };
const proj = ([lon, lat]) => [MAPA.x + (lon + 74.5) / 40.5 * MAPA.w, MAPA.y + (6 - lat) / 40.5 * MAPA.h];
export function regiaoNoPonto(px, py) {
  for (const [id, pts] of Object.entries(POLIGONOS)) {
    let d = false; const p = pts.map(proj);
    for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][1] > py) !== (p[k][1] > py) && px < (p[k][0] - p[i][0]) * (py - p[i][1]) / (p[k][1] - p[i][1]) + p[i][0]) d = !d;
    if (d) return id;
  }
  return null;
}
export function desenharRegioes(g, { selecao, rodovias, avanco = 1 }) {
  const W = g.canvas.width, H = g.canvas.height;
  concreto(g, W, H, '#2b2830', 23);
  spray(g, 70, 90, 120, '#ffd400', 0.25); spray(g, W - 40, 300, 150, '#9b4dff', 0.32);
  estencil(g, 'CINCO REGIÕES', 24, 36, 38, '#ffd400');
  const caminho = pts => { g.beginPath(); pts.map(proj).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); };
  for (const [id, pts] of Object.entries(POLIGONOS)) {
    const sel = selecao.includes(id);
    caminho(pts); g.fillStyle = sel ? REGIOES[id].cor : '#8d8794'; g.fill(); g.lineWidth = sel ? 7 : 3; g.strokeStyle = sel ? '#fff' : TINTA; g.stroke();
  }
  if (rodovias) {
    g.lineCap = 'round';
    for (const r of RODOVIAS) for (const [cor, l] of [[TINTA, 9], ['#ffd400', 5]]) { g.strokeStyle = cor; g.lineWidth = l; g.setLineDash(cor === '#ffd400' ? [14, 8] : []); g.beginPath(); r.map(proj).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.stroke(); }
    g.setLineDash([]);
    const [bx, by] = proj(BRASILIA); g.fillStyle = '#ff3b5c'; g.beginPath(); g.arc(bx, by, 11, 0, 7); g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
    estencil(g, 'Brasília', bx + 14, by - 26, 22);
  }
  for (const [id, c] of Object.entries(CENTRO_ROTULO)) { const [x, y] = proj(c); estencil(g, REGIOES[id].nome, x, y, selecao.includes(id) ? 25 : 19, '#fff', TINTA, 'center'); }
  g.fillStyle = '#fff'; g.font = normal(17, 500); g.textAlign = 'center'; g.fillText('Mapa esquemático, sobre o contorno atual, muito simplificado. Rodovias: traçado ilustrativo.', W / 2, 508, W - 20);

  // curvas
  const x0 = 86, x1 = W - 36, y0 = H - 118, y1 = 566;
  estencil(g, 'POPULAÇÃO URBANA (%)', 24, 538, 27, '#00d0d9');
  g.font = normal(22); g.textBaseline = 'middle';
  for (let v = 0; v <= 100; v += 25) { const y = y0 - (y0 - y1) * v / 100; g.strokeStyle = v === 50 ? '#fff' : 'rgba(255,255,255,.22)'; g.lineWidth = v === 50 ? 4 : 2; g.setLineDash(v === 50 ? [14, 10] : []); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText(v + '%', x0 - 10, y); }
  const X = a => x0 + (a - 1950) / 60 * (x1 - x0), Y = v => y0 - (y0 - y1) * v / 100;
  g.textAlign = 'center'; ANOS_CURVAS.forEach(a => { g.fillStyle = '#fff'; g.fillText(a === 1991 ? '91' : String(a), X(a), y0 + 24); });
  selecao.forEach(id => {
    const R = REGIOES[id], pts = R.valores.map((v, i) => [X(ANOS_CURVAS[i]), Y(v)]);
    const ate = 1 + (pts.length - 1) * avanco;
    for (const [cor, l] of [[TINTA, 13], [R.cor, 7]]) {
      g.strokeStyle = cor; g.lineWidth = l; g.lineJoin = 'round'; g.setLineDash(cor === R.cor ? R.traco : []); g.beginPath();
      pts.forEach(([x, y], i) => { if (i < ate) g[i ? 'lineTo' : 'moveTo'](x, y); });
      const k = Math.floor(ate - 1); if (k < pts.length - 1) { const t = ate - 1 - k; g.lineTo(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t); }
      g.stroke();
    }
    g.setLineDash([]);
    pts.forEach(([x, y], i) => { if (i < ate) { g.fillStyle = R.cor; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); } });
  });
  selecao.forEach((id, k) => { const R = REGIOES[id], x = 40 + k * 340; g.strokeStyle = R.cor; g.lineWidth = 8; g.setLineDash(R.traco); g.beginPath(); g.moveTo(x, H - 58); g.lineTo(x + 60, H - 58); g.stroke(); g.setLineDash([]); estencil(g, R.nome, x + 72, H - 58, 25, R.cor); });
  g.fillStyle = '#fff'; g.font = normal(17, 500); g.textAlign = 'center'; g.fillText('Dado histórico. ' + FONTE_CURVAS, W / 2, H - 20, W - 20);
}

// ---------- corte do subsolo (cena 6) ----------
function seguir(pts, t) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const alvo = Math.max(0, Math.min(1, t)) * d[d.length - 1]; let i = 1; while (i < d.length - 1 && d[i] < alvo) i++;
  const f = (alvo - d[i - 1]) / ((d[i] - d[i - 1]) || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f, i];
}
function tubo(g, pts, cor) { for (const [c, l] of [[TINTA, 22], [cor, 14]]) { g.strokeStyle = c; g.lineWidth = l; g.lineJoin = 'round'; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } }
function pontos(g, pts, t, corDe, n = 9) { for (let k = 0; k < n; k++) { const q = (t + k / n) % 1, [x, y, trecho] = seguir(pts, q); g.fillStyle = corDe(trecho, x); g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); } }
function casa(g, x, y) { g.fillStyle = '#ffd400'; g.fillRect(x - 34, y - 46, 68, 46); g.lineWidth = 4; g.strokeStyle = TINTA; g.strokeRect(x - 34, y - 46, 68, 46); g.fillStyle = '#ff2e88'; g.beginPath(); g.moveTo(x - 44, y - 46); g.lineTo(x, y - 82); g.lineTo(x + 44, y - 46); g.closePath(); g.fill(); g.stroke(); g.fillStyle = TINTA; g.fillRect(x - 10, y - 26, 20, 26); }
function rotulo(g, texto, x, y, cor = '#fff') { estencil(g, texto, x, y, 23, cor, TINTA, 'center'); }
export function desenharCorte(g, { rota, t }) {
  const W = g.canvas.width, H = g.canvas.height, chao = 190;
  g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, W, chao);
  concreto(g, W, H, '#8a5a3a', 31); g.fillStyle = '#9fd8ff'; g.fillRect(0, 0, W, chao);
  g.fillStyle = '#6b4128'; g.fillRect(0, 330, W, 90);
  const poluida = rota === 'lixao' ? Math.min(1, t * 1.4) : 0;
  g.fillStyle = '#2f8fd6'; g.fillRect(0, 420, W, H - 420);
  if (poluida) { g.globalAlpha = poluida * 0.85; spray(g, 300, 450, 150, '#7b2d9e', 0.9); g.globalAlpha = 1; }
  rotulo(g, 'ÁGUA SUBTERRÂNEA', W - 190, 462, '#bfeaff'); rotulo(g, 'SOLO', 66, 396, '#ffd9a8');
  g.fillStyle = '#4a4450'; g.fillRect(0, chao - 8, W, 16);
  if (rota.startsWith('esg')) {
    // rio à direita
    g.fillStyle = rota === 'esg1' ? '#8a7a3a' : '#2f9be0'; g.beginPath(); g.moveTo(690, chao); g.lineTo(730, 300); g.lineTo(W, 300); g.lineTo(W, chao); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke();
    rotulo(g, 'RIO', 800, 168);
    casa(g, 100, chao - 6); rotulo(g, 'CASA', 100, 66);
    if (rota === 'esg1') {
      const rotaP = [[100, 190], [100, 262], [720, 262], [790, 262]];
      tubo(g, [[100, 190], [100, 262], [722, 262]], '#b7b2bd'); pontos(g, rotaP, t, () => '#a85a1e');
      rotulo(g, 'TUBULAÇÃO', 400, 296); rotulo(g, 'SEM TRATAMENTO', 440, 150, '#ff9b6b');
      spray(g, 770, 262, 55, '#a85a1e', 0.6);
    } else {
      const rotaP = [[100, 190], [100, 262], [380, 262], [380, 140], [560, 140], [560, 262], [790, 262]];
      tubo(g, [[100, 190], [100, 262], [384, 262]], '#7ee8ff'); tubo(g, [[560, 190], [560, 262], [722, 262]], '#7ee8ff');
      for (const [x, cor] of [[412, '#a85a1e'], [472, '#8f9c6a'], [532, '#4fd6ff']]) { g.fillStyle = cor; g.fillRect(x - 26, 116, 52, 74); g.lineWidth = 5; g.strokeStyle = TINTA; g.strokeRect(x - 26, 116, 52, 74); }
      pontos(g, rotaP, t, (i, x) => x < 440 ? '#a85a1e' : x < 520 ? '#8f9c6a' : '#4fd6ff', 12);
      rotulo(g, 'REDE COLETORA', 235, 296); rotulo(g, 'ESTAÇÃO DE TRATAMENTO', 472, 86, '#8ee000'); rotulo(g, 'APÓS TRATAR', 662, 296, '#7ee8ff');
    }
  } else if (rota === 'lixao') {
    const r = sorteador(9);
    g.fillStyle = '#5c544c'; g.beginPath(); g.moveTo(170, chao); g.quadraticCurveTo(300, 40, 440, chao); g.closePath(); g.fill(); g.lineWidth = 5; g.strokeStyle = TINTA; g.stroke();
    for (let i = 0; i < 80; i++) { g.fillStyle = ['#ff2e88', '#ffd400', '#00d0d9', '#fff', '#8ee000'][i % 5]; const x = 205 + r() * 205, y = chao - 6 - r() * 62 * (1 - Math.abs(x - 305) / 135); g.fillRect(x, y, 11, 8); }
    casa(g, 80, chao - 6); pontos(g, [[80, 168], [200, 150], [300, 120]], t, () => '#ffd400', 4);
    rotulo(g, 'LIXÃO', 306, 54, '#ff9b6b');
    [250, 305, 362].forEach((x, k) => { const f = Math.min(1, t * 1.4); g.setLineDash([10, 8]); g.strokeStyle = '#b44dff'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, chao); g.lineTo(x + (k - 1) * 20, chao + (450 - chao) * f); g.stroke(); g.setLineDash([]); });
    for (let k = 0; k < 4; k++) { const q = (t * 2 + k / 4) % 1; spray(g, 260 + k * 34, 80 - q * 60, 13, '#d8d8c8', 0.55 * (1 - q)); }
    rotulo(g, 'CHORUME INFILTRA', 520, 372, '#e3b3ff'); rotulo(g, 'GASES ESCAPAM', 500, 90);
  } else { // triagem e aterro sanitário
    casa(g, 70, chao - 6);
    g.fillStyle = '#00d0d9'; g.fillRect(170, 104, 150, 86); g.lineWidth = 5; g.strokeStyle = TINTA; g.strokeRect(170, 104, 150, 86);
    ['#2f6bff', '#ff3b5c', '#3ddc5a', '#ffd400'].forEach((c, i) => { g.fillStyle = c; g.fillRect(182 + i * 33, 146, 27, 40); g.strokeRect(182 + i * 33, 146, 27, 40); });
    rotulo(g, 'TRIAGEM', 245, 80, '#00d0d9'); rotulo(g, 'RECICLÁVEIS VOLTAM À INDÚSTRIA', 270, 36, '#8ee000');
    pontos(g, [[70, 160], [170, 150], [240, 150]], t, () => '#ffd400', 4);
    pontos(g, [[240, 112], [240, 60], [330, 54]], t, () => '#8ee000', 3);
    pontos(g, [[320, 170], [440, 190], [520, 240]], t, () => '#9a948c', 4);
    // célula do aterro
    g.fillStyle = '#6f665c'; g.beginPath(); g.moveTo(450, chao); g.lineTo(500, 310); g.lineTo(800, 310); g.lineTo(850, chao); g.quadraticCurveTo(650, 96, 450, chao); g.closePath(); g.fill(); g.lineWidth = 4; g.strokeStyle = TINTA; g.stroke();
    for (let y = 214; y < 300; y += 32) { g.strokeStyle = '#a99d8c'; g.lineWidth = 4; g.beginPath(); g.moveTo(478, y); g.lineTo(822, y); g.stroke(); }
    g.strokeStyle = TINTA; g.lineWidth = 13; g.beginPath(); g.moveTo(444, 190); g.lineTo(497, 320); g.lineTo(803, 320); g.lineTo(856, 190); g.stroke();
    tubo(g, [[512, 303], [780, 303], [866, 252]], '#b44dff');
    for (const x of [560, 650, 740]) { tubo(g, [[x, 300], [x, 112]], '#ffd400'); spray(g, x, 100 - ((t * 3 + x) % 1) * 10, 9, '#ffd400', 0.5); }
    pontos(g, [[520, 303], [780, 303], [866, 252]], t, () => '#e3b3ff', 4);
    rotulo(g, 'ATERRO SANITÁRIO', 650, 70, '#ffd400'); rotulo(g, 'MANTA IMPERMEABILIZANTE', 620, 346); rotulo(g, 'DRENO DE CHORUME', 700, 378, '#e3b3ff'); rotulo(g, 'CAPTAÇÃO DE GASES', 300, 232, '#ffd400');
    g.strokeStyle = '#ffd400'; g.lineWidth = 3; g.beginPath(); g.moveTo(420, 232); g.lineTo(556, 232); g.stroke();
  }
}
