// SÓ PARA TESTES. Câmera falsa para ensaiar a RA de câmera parada sem webcam.
// Entra com ?camera=simulada (instala sozinho ao ser importado) ou chamando instalarCameraSimulada().
// Troca getUserMedia e enumerateDevices por um canvas.captureStream(30) que desenha um piso xadrez em perspectiva
// (altura 0,30 m, inclinação 20 graus, campo de visão vertical 48 graus) e um quadrado de 30 cm com cantos marcados.
// Oferece 2 dispositivos falsos: 'sim-mundo' (environment) e 'sim-turma' (user).
// Isto prova o fluxo e a matemática da calibração. NÃO prova o comportamento de uma webcam real.

export const DISPOSITIVOS = [
  { deviceId: 'sim-mundo', label: 'Câmera simulada traseira (mundo)', facingMode: 'environment' },
  { deviceId: 'sim-turma', label: 'Câmera simulada frontal (turma)', facingMode: 'user' },
];
export const PADRAO = { altura: 0.30, inclinacao: 20, fov: 48, largura: 1280, altura_px: 720, quadrado: { cx: 0.10, cz: -0.90, lado: 0.30 } };

// Projeta um ponto do mundo (plano y = 0) para pixels do vídeo simulado. null se estiver atrás da câmera.
export function projetar(x, z, c = PADRAO, w = c.largura, h = c.altura_px) {
  const t = c.inclinacao * Math.PI / 180, ty = Math.tan(c.fov * Math.PI / 360);
  const dx = x, dy = -c.altura, dz = z;
  const zc = dy * -Math.sin(t) + dz * -Math.cos(t);                                 // d . f, f = (0,-sin t,-cos t)
  const yc = dy * Math.cos(t) + dz * -Math.sin(t);                                  // d . u, u = (0,cos t,-sin t)
  if (zc <= 0.02) return null;
  return [(dx / (zc * ty * (w / h)) + 1) / 2 * w, (1 - yc / (zc * ty)) / 2 * h];
}

export function instalarCameraSimulada(opcoes = {}) {
  if (window.cameraSimulada) return window.cameraSimulada;
  const cfg = { ...PADRAO, quadrado: { ...PADRAO.quadrado }, ...opcoes };
  cfg.quadrado = { ...PADRAO.quadrado, ...(opcoes.quadrado || {}) };
  const md = navigator.mediaDevices;
  const original = { gum: md?.getUserMedia?.bind(md), enumerar: md?.enumerateDevices?.bind(md) };
  const estado = {
    permitido: false, semMundo: false, falharProxima: null, falharVezes: 0, // falharProxima: nome de erro ('NotAllowedError', ...) para a próxima chamada
    pedidos: [], abertas: [],                                // pedidos: restrições recebidas; abertas: { deviceId, stream, intervalo }
  };

  function desenhar(ctx, w, h) {
    ctx.fillStyle = '#6b8fb3'; ctx.fillRect(0, 0, w, h);
    const c = { ...cfg, largura: w, altura_px: h };
    const tile = 0.10;
    for (let i = -15; i < 15; i++) for (let j = -30; j < 0; j++) {
      const x0 = i * tile, z0 = j * tile, P = [[x0, z0], [x0 + tile, z0], [x0 + tile, z0 + tile], [x0, z0 + tile]].map(p => projetar(p[0], p[1], c, w, h));
      if (P.some(p => !p)) continue;
      ctx.fillStyle = (i + j) % 2 === 0 ? '#c9b99a' : '#8f7f63';
      ctx.beginPath(); ctx.moveTo(...P[0]); P.slice(1).forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.fill();
    }
    const q = cfg.quadrado, m = q.lado / 2;
    const C = [[q.cx - m, q.cz - m], [q.cx + m, q.cz - m], [q.cx + m, q.cz + m], [q.cx - m, q.cz + m]].map(p => projetar(p[0], p[1], c, w, h));
    if (C.every(Boolean)) {
      ctx.strokeStyle = '#111'; ctx.lineWidth = Math.max(2, w / 400);
      ctx.beginPath(); ctx.moveTo(...C[0]); C.slice(1).forEach(p => ctx.lineTo(...p)); ctx.closePath(); ctx.stroke();
      const cores = ['#e53935', '#43a047', '#1e88e5', '#fdd835'];
      C.forEach((p, k) => { ctx.fillStyle = cores[k]; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(4, w / 160), 0, 7); ctx.fill(); });
    }
    ctx.fillStyle = '#fff'; ctx.font = `${Math.round(h / 28)}px sans-serif`; ctx.fillText('CÂMERA SIMULADA', 12, Math.round(h / 22));
  }

  function criarFluxo(disp, largura = cfg.largura, altura = cfg.altura_px) {
    const canvas = document.createElement('canvas'); canvas.width = largura; canvas.height = altura;
    const ctx = canvas.getContext('2d'); desenhar(ctx, largura, altura);
    const stream = canvas.captureStream(30), trilha = stream.getVideoTracks()[0];
    Object.defineProperty(trilha, 'label', { value: disp.label });
    trilha.getSettings = () => ({ deviceId: disp.deviceId, facingMode: disp.facingMode, width: largura, height: altura, frameRate: 30 });
    const intervalo = setInterval(() => { if (trilha.readyState === 'ended') clearInterval(intervalo); else desenhar(ctx, largura, altura); }, 33);
    estado.abertas.push({ deviceId: disp.deviceId, stream, trilha, intervalo });
    return stream;
  }

  const erro = (nome, msg) => { const e = new DOMException(msg || nome, nome); return e; };
  function escolher(v) {
    if (v === true || v == null) return DISPOSITIVOS[1];
    const id = v.deviceId && (v.deviceId.exact ?? v.deviceId.ideal ?? (typeof v.deviceId === 'string' ? v.deviceId : null));
    if (id) { const d = DISPOSITIVOS.find(x => x.deviceId === id); if (!d && v.deviceId.exact) throw erro('OverconstrainedError', 'deviceId'); return d || DISPOSITIVOS[1]; }
    const f = v.facingMode && (v.facingMode.exact ?? v.facingMode.ideal ?? v.facingMode);
    if (f === 'environment') { if (estado.semMundo && v.facingMode.exact) throw erro('OverconstrainedError', 'facingMode'); return estado.semMundo ? DISPOSITIVOS[1] : DISPOSITIVOS[0]; }
    return DISPOSITIVOS[1];
  }

  const gum = async constraints => {
    estado.pedidos.push(JSON.parse(JSON.stringify(constraints || {})));
    if (estado.falharProxima) { const n = estado.falharProxima; if (--estado.falharVezes <= 0) estado.falharProxima = null; throw erro(n); }
    const v = constraints?.video;
    if (!v) throw new TypeError('Simulada: só vídeo');
    const disp = escolher(v);
    estado.permitido = true;
    return criarFluxo(disp);
  };
  const enumerar = async () => estado.permitido
    ? DISPOSITIVOS.map(d => ({ kind: 'videoinput', deviceId: d.deviceId, label: d.label, groupId: d.deviceId, toJSON() { return this; } }))
    : [{ kind: 'videoinput', deviceId: '', label: '', groupId: '', toJSON() { return this; } }]; // antes da permissão o Chrome esconde os dispositivos

  if (md) { md.getUserMedia = gum; md.enumerateDevices = enumerar; }

  const api = window.cameraSimulada = {
    dispositivos: DISPOSITIVOS, config: cfg, estado,
    get abertas() { return estado.abertas; },
    get semMundo() { return estado.semMundo; }, set semMundo(v) { estado.semMundo = !!v; },
    falharProxima(nome, vezes = 1) { estado.falharProxima = nome; estado.falharVezes = vezes; }, // vezes: quantos pedidos seguidos falham
    // Simula a câmera sumindo: para as faixas e avisa com o evento 'ended' (stop() sozinho não dispara o evento).
    parar() { estado.abertas.forEach(a => { if (a.trilha.readyState !== 'ended') { a.trilha.stop(); a.trilha.dispatchEvent(new Event('ended')); } }); },
    // Cantos do quadrado como aparecem na janela largura x altura (object-fit: cover; espelhado inverte x). Ordem: NO, NE, SE, SO.
    cantos({ largura, altura, espelhado = false } = {}) {
      const w = cfg.largura, h = cfg.altura_px, q = cfg.quadrado, m = q.lado / 2;
      const escala = Math.max(largura / w, altura / h), ox = (largura - w * escala) / 2, oy = (altura - h * escala) / 2;
      return [[q.cx - m, q.cz - m], [q.cx + m, q.cz - m], [q.cx + m, q.cz + m], [q.cx - m, q.cz + m]].map(p => {
        const [px, py] = projetar(p[0], p[1], cfg, w, h);
        const x = px * escala + ox; return [espelhado ? largura - x : x, py * escala + oy];
      });
    },
    // Onde o ponto (x, z) do plano aparece na janela largura x altura (mesmo mapeamento de cantos()).
    ponto(x, z, { largura, altura, espelhado = false } = {}) {
      const w = cfg.largura, h = cfg.altura_px, escala = Math.max(largura / w, altura / h), ox = (largura - w * escala) / 2, oy = (altura - h * escala) / 2;
      const [px, py] = projetar(x, z, cfg, w, h), px2 = px * escala + ox; return [espelhado ? largura - px2 : px2, py * escala + oy];
    },
    desinstalar() { api.parar(); if (md) { if (original.gum) md.getUserMedia = original.gum; if (original.enumerar) md.enumerateDevices = original.enumerar; } delete window.cameraSimulada; },
  };
  return api;
}

if (new URLSearchParams(location.search).get('camera') === 'simulada') instalarCameraSimulada();
