// Moradia e áreas poluídas: favela no morro, condomínio murado, palafitas, esgoto no canal e lixo a céu aberto.
import * as THREE from 'three';

export function criarMoradia({ grupo, junta, caixa, predio, pintarVertices, entre, escolher, materialPredio, pontos, instanciar }) {
  const casas = [], janelasAcesas = [];
  const sorte = chance => entre(0, 1) < chance;
  const DESVIO = -1.7;                       // o condomínio fica no lote vizinho ao morro

  // ---- relevo: dois morros à esquerda. O da frente tem a favela no topo; a via elevada entra no de trás
  // perfil do morro: [fração do raio, fração da altura]
  const PERFIL = [[1, 0], [0.86, 0.24], [0.69, 0.62], [0.56, 0.9], [0.47, 1], [0, 1]];
  function alturaEm(m, r) {
    const f = r / m.raio;
    if (f >= 1) return 0;
    for (let i = 1; i < PERFIL.length; i++) if (f >= PERFIL[i][0]) { const [f0, h0] = PERFIL[i - 1], [f1, h1] = PERFIL[i]; return m.alto * (h1 + (h0 - h1) * (f - f1) / (f0 - f1)); }
    return m.alto;
  }
  function morro(m) {
    const geo = new THREE.LatheGeometry(PERFIL.map(([f, h]) => new THREE.Vector2(f * m.raio, h * m.alto)), 26).toNonIndexed();
    const p = geo.attributes.position, cores = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / m.alto;
      c.set(y > 0.96 ? m.topo : escolher(['#4f7a45', '#5c8a4c', '#476f40', '#678f4f']));
      for (let k = 0; k < 3; k++) c.toArray(cores, (i + k) * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    geo.computeVertexNormals();
    const malha = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    malha.position.set(m.x, 0, m.z); grupo.add(malha);
  }
  const FRENTE = { x: -6.55, z: 1.65, raio: 1.5, alto: 1.0, topo: '#9a7a58' };
  const FUNDO = { x: -6.15, z: -1.55, raio: 1.45, alto: 1.1, topo: '#5c8a4c' };
  morro(FRENTE); morro(FUNDO);

  function arvore(m, ang, r) {
    const x = m.x + Math.sin(ang) * r, z = m.z + Math.cos(ang) * r, y = alturaEm(m, r);
    casas.push(pintarVertices(new THREE.SphereGeometry(entre(0.05, 0.085), 6, 4).translate(x, y + 0.03, z), escolher(['#2f6b3a', '#3f7f45', '#35602f'])));
  }
  for (let i = 0; i < 46; i++) arvore(FUNDO, entre(0, 6.28), entre(0.15, 1.38));

  // ---- favela: casas apertadas no topo e descendo a parte alta da encosta
  const PAREDES = ['#c4674a', '#d98b5f', '#e6c07b', '#7fb3b0', '#d46a6a', '#a9bf76', '#e9dcc6', '#8d9bd0'];
  const ESCADA = 0.55;                       // direção da escadaria (0 = frente, positivo = direita)
  const longeDaEscada = ang => Math.abs(Math.atan2(Math.sin(ang - ESCADA), Math.cos(ang - ESCADA)));
  for (let dx = -1.02; dx <= 1.02; dx += 0.155) for (let dz = -1.02; dz <= 1.02; dz += 0.155) {
    const px = dx + entre(-0.02, 0.02), pz = dz + entre(-0.02, 0.02), r = Math.hypot(px, pz), ang = Math.atan2(px, pz);
    if (r > 1.0 || (r > 0.2 && longeDaEscada(ang) * r < 0.13)) continue;
    const chao = alturaEm(FRENTE, r), baixo = alturaEm(FRENTE, r + 0.07), x = FRENTE.x + px, z = FRENTE.z + pz;
    const l = entre(0.11, 0.14), a = entre(0.08, 0.14), giro = entre(-0.25, 0.25);
    if (chao - baixo > 0.01) casas.push(caixa(l, chao - baixo + 0.02, 0.12, x, (chao + baixo) / 2 - 0.01, z, '#8a6a4e', giro));
    casas.push(caixa(l, a, 0.12, x, chao + a / 2, z, escolher(PAREDES), giro));
    casas.push(caixa(l + 0.018, 0.013, 0.138, x, chao + a + 0.006, z, escolher(['#9a5b48', '#8b8d93', '#b3715a']), giro));
    if (sorte(0.3)) casas.push(caixa(0.038, 0.034, 0.038, x + 0.025, chao + a + 0.03, z - 0.02, '#2f6fd1'));
    if (sorte(0.55)) janelasAcesas.push([x, chao + a * 0.6, z + 0.075]);
  }
  for (let r = 0.2; r <= 1.5; r += 0.045) {
    const x = FRENTE.x + Math.sin(ESCADA) * r, z = FRENTE.z + Math.cos(ESCADA) * r;
    casas.push(caixa(0.13, 0.035, 0.05, x, alturaEm(FRENTE, r) + 0.004, z, '#d9cdb8', ESCADA));
  }
  for (let i = 0; i < 60; i++) { const ang = entre(0, 6.28); if (longeDaEscada(ang) > 0.25) arvore(FRENTE, ang, entre(1.12, 1.44)); }

  // ---- boca do túnel onde a via elevada entra no morro de trás
  casas.push(caixa(0.08, 0.3, 0.5, -4.98, 0.58, -0.9, '#b9b4c4'), caixa(0.02, 0.2, 0.36, -4.93, 0.56, -0.9, '#17151f'));

  // ---- condomínio murado, ao pé do morro
  const antes = casas.length;
  casas.push(caixa(1.18, 0.012, 1.3, -2.55, 0.008, 2.7, '#7fb86a'));
  const muro = '#f3ead8';
  casas.push(caixa(1.22, 0.14, 0.03, -2.55, 0.07, 2.04, muro), caixa(0.03, 0.14, 1.32, -3.15, 0.07, 2.7, muro), caixa(0.03, 0.14, 1.32, -1.95, 0.07, 2.7, muro),
    caixa(0.45, 0.11, 0.03, -2.93, 0.055, 3.36, muro), caixa(0.45, 0.11, 0.03, -2.17, 0.055, 3.36, muro),
    caixa(0.12, 0.17, 0.12, -2.65, 0.085, 3.33, '#c9b99b'), caixa(0.3, 0.018, 0.012, -2.45, 0.07, 3.36, '#e5484d'),
    caixa(0.5, 0.016, 0.32, -2.38, 0.018, 2.86, '#f6f2e8'), caixa(0.4, 0.012, 0.23, -2.38, 0.028, 2.86, '#2fc1e0'));
  for (const [x, z] of [[-3.02, 3.15], [-3.02, 2.75], [-2.08, 3.15], [-2.08, 2.5], [-2.08, 2.18], [-2.85, 2.95], [-2.55, 2.6]]) {
    casas.push(caixa(0.016, 0.07, 0.016, x, 0.04, z, '#7a5a40'), pintarVertices(new THREE.SphereGeometry(0.062, 7, 5).translate(x, 0.115, z), '#3f8f4f'));
  }
  casas.slice(antes).forEach(g => g.translate(DESVIO, 0, 0));
  junta([predio(0.3, 0.85, 0.26, -2.88 + DESVIO, 2.28, '#eee3d2'), predio(0.3, 0.68, 0.26, -2.3 + DESVIO, 2.28, '#dbe3ee')], materialPredio);

  // ---- palafitas na margem direita do canal
  casas.push(caixa(0.07, 0.014, 1.35, 1.17, -0.012, 2.72, '#8a6a4a'), caixa(0.3, 0.014, 0.07, 1.3, -0.012, 2.43, '#8a6a4a'), caixa(0.3, 0.014, 0.07, 1.3, -0.012, 3.03, '#8a6a4a'));
  for (let z = 2.17, i = 0; z < 3.34; z += 0.215, i++) for (const x of i % 2 ? [1.03, 1.31] : [1.045, 1.3]) {
    casas.push(caixa(0.15, 0.012, 0.16, x, -0.008, z, '#6f5540'));
    for (const dx of [-0.055, 0.055]) for (const dz of [-0.06, 0.06]) casas.push(caixa(0.012, 0.13, 0.012, x + dx, -0.075, z + dz, '#4e3b2c'));
    const a = entre(0.075, 0.11);
    casas.push(caixa(0.12, a, 0.13, x, a / 2, z, escolher(['#a9825c', '#7f9aa3', '#b5654f', '#c2a56b', '#6f8f72'])));
    casas.push(caixa(0.15, 0.015, 0.15, x, a + 0.006, z, escolher(['#8b8d93', '#8f5a45'])));
    if (i % 2 === 0) janelasAcesas.push([x, a * 0.6, z + 0.075]);
  }

  // ---- cano de esgoto que sai da margem, perto da fábrica
  casas.push(caixa(0.2, 0.06, 0.06, 1.38, -0.055, 1.05, '#6b6f78'), caixa(0.04, 0.075, 0.075, 1.27, -0.055, 1.05, '#4a4d55'));

  // ---- lixo a céu aberto
  casas.push(caixa(0.95, 0.014, 0.56, 2.5, 0.008, 3.13, '#6e5b42'));
  for (let i = 0; i < 150; i++) {
    const x = entre(2.08, 2.92), z = entre(2.9, 3.38), alto = Math.max(0, 1 - Math.hypot((x - 2.45) / 0.45, (z - 3.12) / 0.28)) * 0.16;
    casas.push(caixa(entre(0.025, 0.07), entre(0.015, 0.04), entre(0.025, 0.06), x, 0.02 + Math.random() * alto, z, escolher(['#d8d8d2', '#3d3f45', '#58845a', '#c9783d', '#3e64b0', '#8a6a4c', '#b8b2a0']), entre(0, 3)));
  }
  junta(casas);

  // ---- manchas na água
  const manchas = [
    [1.18, 1.05, 0.2, '#4f3d1c'], [0.98, 1.18, 0.17, '#5b4a20'], [0.82, 1.38, 0.13, '#6a5a2a'],
    [0.9, 2.3, 0.22, '#55521f'], [0.82, 2.75, 0.26, '#4b4a22'], [0.95, 3.18, 0.22, '#5d4a24'], [0.55, 2.55, 0.15, '#5f6a2c'], [0.35, 3.1, 0.12, '#6b5a2a'],
  ];
  const geoMancha = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
  const poluida = instanciar(geoMancha, manchas.length, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }));
  const aux = new THREE.Object3D(), tinta = new THREE.Color();
  manchas.forEach((m, i) => poluida.setColorAt(i, tinta.set(m[3])));

  // pontos de luz fracos nas casas (a moradia também aparece à noite)
  pontos(janelasAcesas, '#ffcf7a', 0.12);

  let tempo = 0;
  return function atualizar(dt) {
    tempo += dt;
    manchas.forEach(([x, z, r], i) => {
      const pulso = 1 + 0.08 * Math.sin(tempo * 0.9 + i);
      aux.position.set(x, -0.112 + i * 0.0002, z); aux.rotation.set(0, i, 0); aux.scale.set(r * pulso, 1, r * 0.7 * pulso); aux.updateMatrix(); poluida.setMatrixAt(i, aux.matrix);
    });
    poluida.instanceMatrix.needsUpdate = true;
  };
}
