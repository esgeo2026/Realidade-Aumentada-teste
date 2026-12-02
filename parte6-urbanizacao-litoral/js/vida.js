// Vida na rua e desafios da cidade: pedestres, ciclistas, café, fumaça, lixo no canal e a moto com duas pessoas.
// Pessoas são figuras simples e exageradas no tamanho, para serem vistas na maquete.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const ROUPAS = ['#e5484d', '#2f7de1', '#ffc53d', '#3cc7a8', '#f5f5f0', '#a56bff', '#ff7fb0', '#4f6b3a'];
const PELES = ['#f1c7a3', '#d9a066', '#b97a4b', '#8d5a36', '#5e3a24'];
export const CAFE = { x: -1.1, z: 2.65 };
export const Z_CICLOVIA = 1.95;
const X_RUA_MOTO = -1.7;
const CHAMINES = [[4.35, 2.55], [3.75, 2.2], [2.55, 0.85]];

export function criarVida({ grupo, junta, caixa, pintarVertices, textura, entre, escolher, fosco, brilhos }) {
  const aux = new THREE.Object3D();
  const tinta = new THREE.Color();
  function instancias(geo, n, cores, material = new THREE.MeshLambertMaterial()) {
    const m = new THREE.InstancedMesh(geo, material, n);
    for (let i = 0; i < n; i++) m.setColorAt(i, tinta.set(escolher(cores)));
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; grupo.add(m); return m;
  }
  function pousar(m, i, x, y, z, giro = 0) {
    aux.position.set(x, y, z); aux.rotation.set(0, giro, 0); aux.scale.setScalar(1); aux.updateMatrix(); m.setMatrixAt(i, aux.matrix);
  }

  // ---- café na calçada
  const pecas = [caixa(0.93, 0.014, 1.27, -1.085, 0.007, 2.715, '#d8c2a4'),
    caixa(0.2, 0.2, 0.9, -0.74, 0.1, 2.72, '#c9674f'), caixa(0.23, 0.025, 0.93, -0.74, 0.212, 2.72, '#5c3a33')];
  for (let i = 0; i < 9; i++) pecas.push(caixa(0.12, 0.012, 0.1, -0.9, 0.15, 2.32 + i * 0.1, i % 2 ? '#fff3df' : '#2f9c8a'));
  const mesas = [];
  for (const x of [-1.4, -1.1]) for (const z of [2.28, 2.7, 3.12]) mesas.push([x, z]);
  mesas.forEach(([x, z], i) => {
    pecas.push(pintarVertices(new THREE.CylinderGeometry(0.05, 0.05, 0.008, 8).translate(x, 0.058, z), '#fffaf0'), caixa(0.012, 0.045, 0.012, x, 0.033, z, '#4a4650'),
      caixa(0.016, 0.018, 0.016, x + 0.018, 0.072, z, '#7a4a2b'));
    if (i % 2 === 0) pecas.push(caixa(0.007, 0.13, 0.007, x, 0.12, z, '#4a4650'), pintarVertices(new THREE.ConeGeometry(0.1, 0.045, 8).translate(x, 0.195, z), escolher(['#ff4fa3', '#ffc53d', '#38c8e0'])));
  });
  junta(pecas);

  // ---- pessoas (sentadas no café e caminhando nas calçadas)
  const caminhos = [
    ['x', 1.51, -4.8, -0.35, 9], ['x', 0.62, -4.8, -0.35, 7], ['x', 0.28, -4.8, -0.35, 5], ['x', 1.51, 1.55, 4.8, 6], ['x', 0.62, 1.55, 4.8, 4],
    ['z', -0.27, 0.65, 3.35, 7], ['z', -1.56, 2.05, 3.35, 4], ['z', -1.56, 0.65, 1.5, 3], ['z', 1.51, 2.1, 3.35, 3], ['z', 1.17, 2.15, 3.3, 3], ['x', 3.41, -4.8, -3.7, 3],
  ];
  const andando = caminhos.flatMap(([eixo, fixo, a, b, n]) => Array.from({ length: n }, () => ({ eixo, fixo: fixo + entre(-0.025, 0.025), a, b, s: entre(a, b), d: escolher([1, -1]), v: entre(0.07, 0.13), fase: entre(0, 6) })));
  const sentados = mesas.flatMap(([x, z]) => [[x - 0.075, z], [x + 0.005, z + 0.082]]);
  const total = andando.length + sentados.length;
  const corpos = instancias(new THREE.CylinderGeometry(0.016, 0.024, 0.07, 6).translate(0, 0.035, 0), total, ROUPAS);
  const cabecas = instancias(new THREE.SphereGeometry(0.019, 8, 6).translate(0, 0.088, 0), total, PELES);
  sentados.forEach(([x, z], i) => { const n = andando.length + i; pousar(corpos, n, x, -0.002, z); pousar(cabecas, n, x, -0.002, z); });

  // ---- ciclovia e ciclistas (a ciclovia acaba nas margens do canal)
  junta([caixa(4.65, 0.008, 0.11, -2.675, 0.013, Z_CICLOVIA, '#b8483f'), caixa(3.5, 0.008, 0.11, 3.25, 0.013, Z_CICLOVIA, '#b8483f')]);
  const roda = x => new THREE.TorusGeometry(0.028, 0.0055, 5, 10).translate(x, 0.033, 0);
  const bicicleta = mergeGeometries([roda(-0.036), roda(0.036),
    new THREE.BoxGeometry(0.075, 0.008, 0.008).translate(0, 0.05, 0), new THREE.BoxGeometry(0.008, 0.03, 0.008).translate(0.032, 0.062, 0),
    new THREE.BoxGeometry(0.024, 0.055, 0.026).rotateZ(-0.5).translate(0.002, 0.092, 0), new THREE.BoxGeometry(0.026, 0.026, 0.026).translate(0.024, 0.13, 0)]);
  const ciclistas = Array.from({ length: 8 }, (_, i) => { const leste = i >= 5, d = i % 2 ? 1 : -1; const [a, b] = leste ? [1.55, 4.95] : [-4.95, -0.38]; return { a, b, d, s: entre(a, b), v: entre(0.22, 0.34) }; });
  const bikes = instancias(bicicleta, ciclistas.length, ['#1fd1b0', '#ffe066', '#ff6f91', '#7ad7ff']);

  // ---- moto com duas pessoas
  const moto = new THREE.Group();
  const roda2 = z => pintarVertices(new THREE.TorusGeometry(0.03, 0.01, 6, 10).rotateY(Math.PI / 2).translate(0, 0.035, z), '#111115');
  const pecasMoto = [roda2(-0.055), roda2(0.055), caixa(0.036, 0.035, 0.12, 0, 0.058, 0, '#2b2d38'), caixa(0.07, 0.008, 0.01, 0, 0.095, 0.055, '#c9c9d2')];
  for (const [z, inclina] of [[0.018, 0.25], [-0.036, 0.08]]) {
    pecasMoto.push(pintarVertices(new THREE.BoxGeometry(0.042, 0.065, 0.03).rotateX(inclina).translate(0, 0.108, z), '#3a3d4d'),
      pintarVertices(new THREE.SphereGeometry(0.025, 8, 6).translate(0, 0.162, z + inclina * 0.05), '#15151c'));
  }
  junta(pecasMoto, fosco, moto); moto.scale.setScalar(1.15); grupo.add(moto);
  const anel = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.17, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd400', transparent: true, depthWrite: false }));
  anel.visible = false; grupo.add(anel);
  const TRECHO = [0.55, 3.38];
  let motoZ = 1.0, motoSentido = 1;

  // ---- chaminés e fumaça
  junta(CHAMINES.flatMap(([x, z]) => [caixa(0.09, 0.5, 0.09, x, 0.25, z, '#a0705e'), caixa(0.11, 0.04, 0.11, x, 0.5, z, '#4a4650')]));
  const nuvem = textura(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  function fumaca(n, tam, cor, opacidade, nascer, subir) {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
    const g0 = Array.from({ length: n }, () => ({ idade: Math.random(), origem: nascer() }));
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ map: nuvem, color: cor, size: tam, transparent: true, opacity: opacidade, depthWrite: false });
    const p = new THREE.Points(g, m); p.frustumCulled = false; grupo.add(p); brilhos.push({ m, tam });
    return dt => {
      g0.forEach((q, i) => {
        q.idade += dt * 0.22; if (q.idade > 1) { q.idade -= 1; q.origem = nascer(); }
        const [x, y, z] = q.origem;
        pos.set([x + q.idade * 0.55 + Math.sin(i + q.idade * 6) * 0.03, y + q.idade * subir, z + Math.cos(i * 3 + q.idade * 5) * 0.05], i * 3);
      });
      g.attributes.position.needsUpdate = true;
    };
  }
  let proxima = 0;
  const fumacaFabrica = fumaca(60, 0.3, '#8d7d78', 0.55, () => { const [x, z] = CHAMINES[proxima++ % CHAMINES.length]; return [x, 0.55, z]; }, 0.9);
  const fumacaTransito = fumaca(45, 0.24, '#a59689', 0.34, () => [entre(-3.2, 2.6), 0.52, -0.97], 0.4);

  // ---- lixo boiando no canal
  const lixo = instancias(new THREE.BoxGeometry(0.032, 0.012, 0.024), 46, ['#f2f2ee', '#58a55c', '#e0873c', '#3e6fd6', '#8a6a4c']);
  const boiando = Array.from({ length: 46 }, (_, i) => i < 32 ? { x: entre(-0.18, 0.12), z: entre(2.05, 3.35), g: entre(0, 6) } : { x: entre(-0.15, 1.3), z: entre(-3.3, 3.3), g: entre(0, 6) });

  const fumacaLixo = fumaca(18, 0.17, '#8b867a', 0.4, () => [entre(2.25, 2.7), 0.15, entre(3.0, 3.25)], 0.45);

  let tempo = 0;
  function atualizar(dt) {
    tempo += dt;
    andando.forEach((p, i) => {
      p.s += p.d * p.v * dt; if (p.s > p.b) { p.s = p.b; p.d = -1; } if (p.s < p.a) { p.s = p.a; p.d = 1; }
      const x = p.eixo === 'x' ? p.s : p.fixo, z = p.eixo === 'x' ? p.fixo : p.s, y = Math.abs(Math.sin(tempo * 9 + p.fase)) * 0.008;
      pousar(corpos, i, x, y, z); pousar(cabecas, i, x, y, z);
    });
    ciclistas.forEach((c, i) => {
      c.s += c.d * c.v * dt; if (c.s > c.b) { c.s = c.b; c.d = -1; } if (c.s < c.a) { c.s = c.a; c.d = 1; }
      pousar(bikes, i, c.s, 0.012, Z_CICLOVIA + c.d * 0.025, c.d > 0 ? 0 : Math.PI);
    });
    // a moto passa devagar junto às mesas
    const velocidade = Math.abs(motoZ - CAFE.z) < 0.55 ? 0.1 : 0.45;
    motoZ += motoSentido * velocidade * dt;
    if (motoZ > TRECHO[1]) { motoZ = TRECHO[1]; motoSentido = -1; } if (motoZ < TRECHO[0]) { motoZ = TRECHO[0]; motoSentido = 1; }
    moto.position.set(X_RUA_MOTO + motoSentido * -0.05, 0.012, motoZ); moto.rotation.y = motoSentido > 0 ? 0 : Math.PI;
    anel.position.set(moto.position.x, 0.03, motoZ); anel.material.opacity = 0.55 + 0.4 * Math.sin(tempo * 4);
    boiando.forEach((l, i) => pousar(lixo, i, l.x + Math.sin(tempo * 0.3 + l.g) * 0.02, -0.108 + Math.sin(tempo * 1.4 + l.g) * 0.003, l.z, l.g + tempo * 0.05));
    fumacaFabrica(dt); fumacaTransito(dt); fumacaLixo(dt);
    corpos.instanceMatrix.needsUpdate = cabecas.instanceMatrix.needsUpdate = bikes.instanceMatrix.needsUpdate = lixo.instanceMatrix.needsUpdate = true;
  }

  return { atualizar, moto, destacarMoto(sim) { anel.visible = sim; } };
}
