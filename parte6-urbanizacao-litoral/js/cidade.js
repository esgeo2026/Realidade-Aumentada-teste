// Cena 1 do Ipê Litoral: centro ao entardecer, canal e ponte levadiça. Tudo feito por código, sem arquivos de modelo.
// Largura 10 (x), profundidade 7 (z), chão em y = 0. Cidade fictícia.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { criarVida, CAFE, Z_CICLOVIA } from './vida.js';
import { criarMoradia } from './moradia.js';

const CANAL = [-0.2, 1.4];            // margens do canal em x
const Z_PONTE = 1.7, Z_VIA = -0.9, Y_VIA = 0.46;
const CICLO = 24;                     // segundos de um ciclo do barco e da ponte

let semente = 7;
const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
const entre = (a, b) => a + sorte() * (b - a);
const escolher = lista => lista[Math.floor(sorte() * lista.length)];
const suave = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

function textura(l, a, desenhar) {
  const c = document.createElement('canvas'); c.width = l; c.height = a;
  desenhar(c.getContext('2d'), l, a);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
// duas texturas com o mesmo desenho: fachada de dia e janelas acesas à noite
function janelas(cores, chance) {
  const mapa = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) mapa.push(sorte() < chance ? escolher(cores) : null);
  const pintar = (noite) => textura(128, 256, (g, l, a) => {
    g.fillStyle = noite ? '#000' : '#e9e6e2'; g.fillRect(0, 0, l, a);
    mapa.forEach((cor, i) => {
      g.fillStyle = noite ? (cor || '#05040a') : (i % 5 ? '#6f8aa6' : '#8fa9c2');
      g.fillRect((i % 8) * 16 + 4, Math.floor(i / 8) * 16 + 4, 9, 10);
    });
    g.fillStyle = noite ? '#000' : '#e9e6e2'; g.fillRect(0, 0, 3, 3);
  });
  return { dia: pintar(false), noite: pintar(true) };
}

function pintarVertices(geo, cor) {
  const c = new THREE.Color(cor), n = geo.attributes.position.count, v = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(v, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(v, 3));
  return geo;
}
function caixa(l, a, p, x, y, z, cor, giro = 0) {
  const g = new THREE.BoxGeometry(l, a, p);
  if (giro) g.rotateY(giro);
  g.translate(x, y, z);
  return pintarVertices(g, cor);
}
// caixa de prédio: as janelas mantêm o mesmo tamanho em qualquer altura; topo e fundo ficam sem janela
function predio(l, a, p, x, z, cor, y0 = 0) {
  const g = new THREE.BoxGeometry(l, a, p), uv = g.attributes.uv;
  const du = Math.floor(sorte() * 8) / 8, dv = Math.floor(sorte() * 16) / 16;
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    if (face === 2 || face === 3) { uv.setXY(i, 0.004, 0.996); continue; }
    const largura = face < 2 ? p : l;
    uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(largura / 0.1)) / 8 + du, uv.getY(i) * Math.max(1, Math.round(a / 0.1)) / 16 + dv);
  }
  g.translate(x, y0 + a / 2, z);
  return pintarVertices(g, cor);
}

export function criarCidade() {
  const grupo = new THREE.Group(), base = new THREE.Group();
  grupo.add(base);
  const noturnos = [];                 // funções que recebem o quanto é noite (0 a 1)
  const fosco = new THREE.MeshLambertMaterial({ vertexColors: true });
  const junta = (lista, material = fosco, pai = grupo) => { const m = new THREE.Mesh(mergeGeometries(lista), material); lista.forEach(g => g.dispose()); pai.add(m); return m; };

  // ---- chão e margens
  junta([
    caixa(CANAL[0] + 8.15, 0.3, 7, (CANAL[0] - 8.15) / 2, -0.15, 0, '#5b6157'),
    caixa(5 - CANAL[1], 0.3, 7, (CANAL[1] + 5) / 2, -0.15, 0, '#5b6157'),
    caixa(CANAL[1] - CANAL[0], 0.1, 7, (CANAL[0] + CANAL[1]) / 2, -0.25, 0, '#1b2a3a'),
  ], fosco, base);

  // ---- água com reflexos que escorrem
  const agua = new THREE.Mesh(new THREE.PlaneGeometry(CANAL[1] - CANAL[0], 7).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2f86a8' }));
  agua.position.set((CANAL[0] + CANAL[1]) / 2, -0.12, 0); grupo.add(agua);
  const riscos = textura(128, 256, (g) => {
    for (let i = 0; i < 90; i++) { g.fillStyle = escolher(['#ff4fa3', '#ffb347', '#59e1ff', '#ffe08a']); g.globalAlpha = entre(0.25, 0.8); g.fillRect(entre(0, 124), entre(0, 252), entre(1, 3), entre(6, 22)); }
  });
  riscos.repeat.set(1, 3);
  const reflexo = new THREE.Mesh(agua.geometry, new THREE.MeshBasicMaterial({ map: riscos, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  reflexo.position.copy(agua.position); reflexo.position.y += 0.005; grupo.add(reflexo);
  noturnos.push(n => { reflexo.material.opacity = 0.08 + 0.6 * n; agua.material.color.set('#2f86a8').lerp(new THREE.Color('#1c1f4a'), n); });

  // ---- ruas
  const ruas = [];
  const rua = (l, p, x, z) => ruas.push(caixa(l, 0.012, p, x, 0.006, z, '#33343c'));
  [[-5, CANAL[0]], [CANAL[1], 5]].forEach(([a, b]) => { [Z_PONTE, 0.45, -2.2].forEach(z => rua(b - a, 0.24, (a + b) / 2, z)); });
  [-3.4, -1.7, -0.45, 1.65, 3.2].forEach(x => rua(0.2, 7, x, 0));
  junta(ruas);

  // ---- via elevada
  const via = [caixa(10, 0.07, 0.34, 0, Y_VIA - 0.045, Z_VIA, '#6c6a78'), caixa(10, 0.04, 0.025, 0, Y_VIA + 0.005, Z_VIA - 0.17, '#b9b4c4'), caixa(10, 0.04, 0.025, 0, Y_VIA + 0.005, Z_VIA + 0.17, '#b9b4c4')];
  for (let x = -4.6; x < 5; x += 0.9) if (x < CANAL[0] - 0.05 || x > CANAL[1] + 0.05) via.push(caixa(0.1, Y_VIA - 0.08, 0.2, x, (Y_VIA - 0.08) / 2, Z_VIA, '#8b8794'));
  junta(via);

  // ---- prédios altos do centro (três tons de janela)
  const estilos = [janelas(['#ffd27a', '#ffe9b0', '#ffb45e'], 0.55), janelas(['#9fe8ff', '#d9f6ff', '#6fc3ff'], 0.45), janelas(['#ff9ad0', '#ffd0a8', '#c9a6ff'], 0.4)];
  const lotes = [[], [], []], tintas = ['#d9cfd6', '#b9c4d8', '#cdb7c9', '#a8b6c9', '#e0d3c2'];
  const neon = [], topos = [];
  for (const [x0, x1] of [[-4.8, -3.6], [-3.2, -1.9], [-1.55, -0.65], [-0.25 + 2.1, 3.0], [3.4, 4.8]]) {
    for (const z of [-3.05, -2.65, -1.75, -1.4]) {
      let x = x0;
      while (x < x1 - 0.25) {
        const l = Math.min(entre(0.28, 0.5), x1 - x), p = entre(0.24, 0.34);
        const centro = 1 - Math.min(1, Math.abs(x + 1.2) / 5);
        const a = entre(0.45, 1.0) + (z < -2.2 ? entre(0.2, 1.0) : 0) * centro;
        const e = Math.floor(sorte() * 3), cor = escolher(tintas);
        lotes[e].push(predio(l, a, p, x + l / 2, z, cor));
        if (sorte() < 0.3) lotes[e].push(predio(l * 0.6, 0.22, p * 0.6, x + l / 2, z, cor, a));
        if (sorte() < 0.28) { const c = escolher(['#ff3fa4', '#38e8ff', '#ffb238', '#a56bff']); neon.push(caixa(l + 0.012, 0.025, p + 0.012, x + l / 2, a - 0.04, z, c)); }
        if (a > 1.3) topos.push([x + l / 2, a + 0.05, z]);
        x += l + 0.07;
      }
    }
  }
  // torre mais alta, ponto de referência
  const TORRE = [-1.15, 2.55, -2.65];
  lotes[0].push(predio(0.42, 2.3, 0.36, TORRE[0], TORRE[2], '#e8d9c0'), predio(0.26, 0.25, 0.22, TORRE[0], TORRE[2], '#e8d9c0', 2.3));
  neon.push(caixa(0.44, 0.03, 0.38, TORRE[0], 2.27, TORRE[2], '#ffb238'), caixa(0.02, 0.3, 0.02, TORRE[0], 2.7, TORRE[2], '#c9c3d6'));
  // quadras intermediárias, prédios médios
  for (const [x, z] of [[-4.3, -0.25], [-2.6, -0.28], [-1.1, -0.25], [2.4, -0.28], [4.1, -0.25]]) lotes[Math.floor(sorte() * 3)].push(predio(entre(0.55, 0.85), entre(0.3, 0.62), 0.42, x, z, escolher(tintas)), predio(0.3, entre(0.2, 0.42), 0.3, x + 0.55 * (x > 4 ? -1 : 1), z - 0.02, escolher(tintas)));
  const materiais = [];
  lotes.forEach((lista, i) => {
    const m = new THREE.MeshLambertMaterial({ vertexColors: true, map: estilos[i].dia, emissive: '#ffffff', emissiveMap: estilos[i].noite });
    materiais.push(m); junta(lista, m); noturnos.push(n => { m.emissiveIntensity = n; });
  });

  // ---- casas baixas e galpões perto do canal
  const casas = [];
  for (const [x0, x1, z0, z1] of [[-4.85, -3.65, 0.75, 1.45], [-3.15, -1.95, 0.75, 1.45], [-1.45, -0.7, 0.75, 1.45], [3.5, 4.8, 0.75, 1.45], [-3.15, -1.95, 2.0, 3.35]]) {
    for (let x = x0 + 0.15; x <= x1 - 0.1; x += 0.36) for (let z = z0 + 0.14; z <= z1 - 0.1; z += 0.34) {
      if (sorte() < 0.18) continue;
      const a = entre(0.1, 0.22), l = entre(0.18, 0.27);
      casas.push(caixa(l, a, 0.2, x, a / 2, z, escolher(['#e7c6a0', '#d99a86', '#a9c3b4', '#efe3d0', '#b7a9c9'])));
      casas.push(caixa(l + 0.03, 0.035, 0.23, x, a + 0.018, z, escolher(['#8e4b3c', '#5c5f70', '#a86a4a'])));
    }
  }
  for (const [x, z, l, p] of [[2.35, 0.95, 0.9, 0.5], [2.3, 2.45, 0.8, 0.55], [4.0, 2.4, 1.2, 0.7]]) {
    casas.push(caixa(l, 0.2, p, x, 0.1, z, '#cfd3da'), caixa(l + 0.05, 0.05, p + 0.05, x, 0.225, z, '#6e7a8c'));
  }
  junta(casas);

  // ---- palmeiras
  const lugares = [];
  for (let z = -0.45; z < 3.4; z += 0.33) { if (Math.abs(z - Z_PONTE) < 0.25 || Math.abs(z - 0.45) < 0.2) continue; lugares.push([CANAL[0] - 0.1, z], [CANAL[1] + 0.09, z + 0.1]); }
  for (let x = 2.0; x < 4.9; x += 0.42) if (Math.abs(x - 3.2) > 0.2) lugares.push([x, 2.1]);
  const tronco = new THREE.CylinderGeometry(0.011, 0.018, 0.26, 5).translate(0, 0.13, 0);
  const folhas = mergeGeometries([0, 1, 2, 3, 4, 5].map(i => new THREE.ConeGeometry(0.028, 0.15, 4).rotateZ(-Math.PI / 2 - 0.35).translate(0.07, -0.012, 0).rotateY(i * Math.PI / 3).translate(0, 0.27, 0)));
  const palmT = new THREE.InstancedMesh(tronco, new THREE.MeshLambertMaterial({ color: '#8a6a4c' }), lugares.length);
  const palmF = new THREE.InstancedMesh(folhas, new THREE.MeshLambertMaterial({ color: '#3f9b57' }), lugares.length);
  const aux = new THREE.Object3D();
  lugares.forEach(([x, z], i) => { aux.position.set(x, 0, z); aux.rotation.set(0, entre(0, 6), 0); aux.scale.setScalar(entre(0.8, 1.15)); aux.updateMatrix(); palmT.setMatrixAt(i, aux.matrix); palmF.setMatrixAt(i, aux.matrix); });
  grupo.add(palmT, palmF);

  const letreiros = junta(neon, new THREE.MeshBasicMaterial({ vertexColors: true }));
  noturnos.push(n => letreiros.material.color.setScalar(0.55 + 0.45 * n));

  // ---- ponte levadiça
  const meio = (CANAL[1] - CANAL[0]) / 2;
  const folhasPonte = [1, -1].map(lado => {
    const g = new THREE.Group(); g.position.set(lado > 0 ? CANAL[0] : CANAL[1], 0.012, Z_PONTE);
    junta([
      caixa(meio - 0.008, 0.05, 0.3, lado * meio / 2, -0.012, 0, '#4a4650'),
      caixa(meio - 0.008, 0.06, 0.02, lado * meio / 2, 0.04, 0.15, '#e8a23c'),
      caixa(meio - 0.008, 0.06, 0.02, lado * meio / 2, 0.04, -0.15, '#e8a23c'),
    ], fosco, g);
    grupo.add(g); return g;
  });
  junta([CANAL[0] - 0.06, CANAL[1] + 0.06].flatMap((x, i) => [
    caixa(0.18, 0.34, 0.14, x + (i ? 0.06 : -0.06), 0.17, Z_PONTE + 0.26, '#d8cfc0'),
    caixa(0.2, 0.04, 0.16, x + (i ? 0.06 : -0.06), 0.36, Z_PONTE + 0.26, '#8e4b3c'),
  ]));

  // ---- barcos
  function barco(escala, mastro) {
    const g = new THREE.Group();
    const pecas = [caixa(0.2, 0.07, 0.42, 0, 0.035, 0, '#f1ede4'), caixa(0.13, 0.07, 0.16, 0, 0.1, -0.05, '#3a6ea5'), pintarVertices(new THREE.ConeGeometry(0.1, 0.16, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4).scale(1, 0.5, 1).translate(0, 0.035, 0.28), '#f1ede4')];
    if (mastro) pecas.push(caixa(0.015, 0.2, 0.015, 0, 0.22, 0.08, '#d9534f'));
    junta(pecas, fosco, g); g.scale.setScalar(escala); g.position.y = -0.115; grupo.add(g); return g;
  }
  const grande = barco(1, true); grande.position.x = (CANAL[0] + CANAL[1]) / 2;
  const parado1 = barco(0.55, false); parado1.position.set(CANAL[0] + 0.17, -0.115, 2.9);
  const parado2 = barco(0.55, false); parado2.position.set(CANAL[1] - 0.17, -0.115, 0.05);

  // ---- carros
  const faixas = [
    { z: Z_PONTE + 0.065, y: 0.012, sentido: 1, n: 7, ponte: true }, { z: Z_PONTE - 0.065, y: 0.012, sentido: -1, n: 7, ponte: true },
    { z: Z_VIA + 0.075, y: Y_VIA, sentido: 1, n: 9 }, { z: Z_VIA - 0.075, y: Y_VIA, sentido: -1, n: 30, engarrafada: true },
  ];
  const carros = faixas.flatMap(f => Array.from({ length: f.n }, (_, i) => ({ f, s: -5 + (i + entre(0.1, 0.8)) * 10 / f.n, v: entre(0.5, 0.62) })));
  const lataria = new THREE.InstancedMesh(new THREE.BoxGeometry(0.15, 0.065, 0.085), new THREE.MeshLambertMaterial(), carros.length);
  carros.forEach((c, i) => lataria.setColorAt(i, new THREE.Color(escolher(['#e5484d', '#f5f5f0', '#2f7de1', '#ffc53d', '#2b2d38', '#3cc7a8']))));
  lataria.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lataria.frustumCulled = false; grupo.add(lataria);

  // ---- brilhos (postes, faróis, topo dos prédios)
  const halo = textura(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const brilhos = [];
  function pontos(posicoes, cor, tam) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(posicoes.flat(), 3));
    const m = new THREE.PointsMaterial({ map: halo, color: cor, size: tam, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const p = new THREE.Points(g, m); p.frustumCulled = false; grupo.add(p); brilhos.push({ m, tam }); noturnos.push(n => { m.opacity = n; p.visible = n > 0.02; });
    return p;
  }
  const postes = [];
  for (let x = -4.8; x <= 4.8; x += 0.42) if (x < CANAL[0] || x > CANAL[1]) postes.push([x, 0.13, Z_PONTE + 0.15], [x + 0.2, 0.11, 0.6], [x, 0.11, -2.34]);
  for (let x = -4.8; x <= 4.8; x += 0.5) postes.push([x, Y_VIA + 0.1, Z_VIA - 0.18]);
  for (let z = -3.3; z <= 3.3; z += 0.45) postes.push([-1.82, 0.11, z], [3.32, 0.11, z]);
  pontos(postes, '#ffb04a', 0.36);
  pontos(topos, '#ff3b3b', 0.2);
  const farois = pontos(carros.map(() => [0, 0, 0]), '#fff2cc', 0.27), lanternas = pontos(carros.map(() => [0, 0, 0]), '#ff3340', 0.19);

  // ---- helicóptero
  const heli = new THREE.Group(), rotor = new THREE.Group();
  junta([caixa(0.2, 0.09, 0.09, 0, 0, 0, '#2b2d38'), caixa(0.2, 0.025, 0.025, -0.19, 0.01, 0, '#2b2d38'), caixa(0.02, 0.08, 0.015, -0.28, 0.035, 0, '#e5484d')], fosco, heli);
  junta([caixa(0.44, 0.008, 0.025, 0, 0, 0, '#d6d6de'), caixa(0.025, 0.008, 0.44, 0, 0, 0, '#d6d6de')], fosco, rotor);
  rotor.position.y = 0.07; heli.add(rotor); grupo.add(heli);

  // ---- moradia e áreas poluídas
  const instanciar = (geo, n, material) => { const m = new THREE.InstancedMesh(geo, material, n); m.frustumCulled = false; grupo.add(m); return m; };
  const moradia = criarMoradia({ grupo, junta, caixa, predio, pintarVertices, entre, escolher, materialPredio: materiais[0], pontos, instanciar });

  // ---- vida na rua e desafios
  const vida = criarVida({ grupo, junta, caixa, pintarVertices, textura, entre, escolher, fosco, brilhos });

  // ---- animação
  let tempo = 4, abertura = 0, segurar = false;
  function atualizar(dt) {
    tempo += dt;
    const p = tempo % CICLO;
    grande.position.z = -3.2 + 6.4 * Math.min(p / 16, 1);
    grande.visible = p < 16.3;
    const automatica = suave((p - 8) / 2) - suave((p - 15) / 2);
    const alvo = segurar ? 1 : automatica;
    abertura += Math.max(-dt * 0.6, Math.min(dt * 0.6, alvo - abertura));
    folhasPonte[0].rotation.z = abertura * 1.15; folhasPonte[1].rotation.z = -abertura * 1.15;

    const fechada = abertura < 0.03 && alvo < 0.03;
    const pf = farois.geometry.attributes.position, pl = lanternas.geometry.attributes.position;
    carros.forEach((c, i) => {
      const d = c.f.sentido;
      // no trecho central da faixa engarrafada o trânsito anda e para
      const preso = c.f.engarrafada && c.s > -3.4 && c.s < 2.8;
      let s = c.s + d * (preso ? 0.11 * Math.max(0, Math.sin(tempo * 1.6 + c.s * 2.2)) : c.v) * dt;
      // não encosta no carro da frente
      for (const o of carros) if (o !== c && o.f === c.f) { const frente = (o.s - c.s) * d; if (frente > 0 && (o.s - s) * d < 0.19) s = o.s - d * 0.19; }
      if ((s - c.s) * d < 0) s = c.s;
      if (c.f.ponte) {
        // para antes do canal enquanto a ponte está aberta
        const linha = d > 0 ? CANAL[0] - 0.14 : CANAL[1] + 0.14;
        if (!fechada && (c.s - linha) * d <= 0 && (s - linha) * d > 0) s = linha;
        // em cima da ponte quando ela começa a abrir: o carro sai logo
        if (!fechada && c.s > CANAL[0] - 0.1 && c.s < CANAL[1] + 0.1) s = c.s + d * 1.4 * dt;
      }
      if (s * d > 5) { const livre = !carros.some(o => o !== c && o.f === c.f && Math.abs(o.s + d * 5) < 0.22); s = livre ? -d * 5 : d * 5; }
      c.s = s;
      aux.position.set(s, c.f.y + 0.036, c.f.z); aux.rotation.set(0, 0, 0); aux.scale.setScalar(1); aux.updateMatrix(); lataria.setMatrixAt(i, aux.matrix);
      pf.setXYZ(i, s + d * 0.085, c.f.y + 0.04, c.f.z); pl.setXYZ(i, s - d * 0.085, c.f.y + 0.04, c.f.z);
    });
    lataria.instanceMatrix.needsUpdate = pf.needsUpdate = pl.needsUpdate = true;

    heli.position.set(Math.cos(tempo * 0.22) * 3.6, 2.9 + Math.sin(tempo * 0.7) * 0.06, -0.8 + Math.sin(tempo * 0.22) * 1.9);
    heli.rotation.y = -tempo * 0.22 - Math.PI / 2; rotor.rotation.y += dt * 22;
    riscos.offset.y = (tempo * 0.025) % 1;
    vida.atualizar(dt);
    moradia(dt);
  }

  return {
    grupo, base, atualizar,
    noite(n) { noturnos.forEach(f => f(n)); },
    // o tamanho dos pontos não acompanha a escala do grupo: precisa ser ajustado junto
    escalaBrilhos(s) { brilhos.forEach(b => { b.m.size = b.tam * s; }); },
    segurarPonte(sim) { segurar = sim; },
    get ponteAberta() { return abertura > 0.5; },
    get ponteFechada() { return abertura < 0.01; },
    moto: vida.moto, destacarMoto: vida.destacarMoto,
    pontos: {
      torre: [TORRE[0], 2.95, TORRE[2]], via: [-3.4, Y_VIA + 0.25, Z_VIA], ponte: [(CANAL[0] + CANAL[1]) / 2, 0.55, Z_PONTE],
      predios: [3.9, 1.45, -2.6],
      favela: [-6.55, 1.32, 1.65], palafitas: [1.17, 0.28, 2.85], segregacao: [-4.75, 0.2, 3.36], rio: [0.75, 0.12, 1.2], lixao: [2.5, 0.28, 3.12],
      transito: [0.1, Y_VIA + 0.22, Z_VIA - 0.07], poluicao: [4.2, 0.9, 2.5], inseguranca: [-1.7, 0.3, 1.0],
      ciclovia: [-3.1, 0.2, Z_CICLOVIA], cafe: [CAFE.x + 0.1, 0.32, CAFE.z + 0.35],
    },
  };
}
