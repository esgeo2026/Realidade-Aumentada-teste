// Modelo QUALITATIVO da chuva e do rio. Não calcula vazão nem volume de uma bacia real.
// A água passa por três "caixas" em sequência: encostas, afluentes e rio principal.
// Cada caixa enche e esvazia com atraso. Por isso o rio responde depois da chuva.

export const CHUVAS = { nenhuma: 0, leve: 0.35, forte: 1 };

export function novoEstado() {
  return { tipo: 'nenhuma', chuva: 0, umidade: 0, infiltracao: 0, encosta: 0, afluentes: 0, rio: 0,
    nivelAfluentes: 0, nivelRio: 0, tendencia: 0, choveu: false };
}

// transforma a quantidade de água em nível: 0 = normal, 1 = elevado, 2 = extravasado
function nivel(q) {
  const P = [[0, 0], [0.20, 0.45], [0.42, 1], [0.76, 2]];
  for (let i = 1; i < P.length; i++) {
    if (q <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (q - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
  }
  return 2;
}
const encher = (atual, entrada, subir, descer, dt) => atual + (entrada - atual) * Math.min(1, dt / (entrada > atual ? subir : descer));

function umPasso(e, dt) {
  e.chuva += (CHUVAS[e.tipo] - e.chuva) * Math.min(1, dt / 1.2);
  if (e.tipo === 'nenhuma' && e.chuva < 0.004) e.chuva = 0;
  // o solo vai ficando encharcado e passa a infiltrar menos
  e.umidade = Math.max(0, Math.min(1, e.umidade + (e.chuva * 0.045 - e.umidade * 0.006) * dt));
  e.infiltracao = Math.min(e.chuva * 0.75, 0.40 * (1 - 0.55 * e.umidade));
  const escoa = e.chuva - e.infiltracao;
  e.encosta = encher(e.encosta, escoa, 3, 6, dt);
  e.afluentes = encher(e.afluentes, e.encosta, 5, 9, dt);
  const antes = e.rio;
  e.rio = encher(e.rio, e.afluentes, 10, 15, dt);
  e.tendencia = (e.rio - antes) / dt;
  e.nivelAfluentes = nivel(e.afluentes);
  e.nivelRio = nivel(e.rio);
  if (e.chuva > 0.02) e.choveu = true;
}

export function avancar(e, dt) {
  while (dt > 0) { const p = Math.min(0.05, dt); umPasso(e, p); dt -= p; }
  return e;
}

export function nomeDoNivel(n) { return n < 0.5 ? 'normal' : n <= 1.12 ? 'elevado' : 'extravasado'; }

// pesos das formas de água do modelo 3D (elevado, extravasado) para um nível de 0 a 2
export function pesos(n) { return n <= 1 ? [n, 0] : [2 - n, n - 1]; }

// altura da água acima do leito, a partir das três alturas gravadas no modelo
export function fundura(niveis, n) { const [a, b] = pesos(n); return niveis[0] + a * (niveis[1] - niveis[0]) + b * (niveis[2] - niveis[0]); }

// frase que ajuda o aluno a ligar a chuva ao nível do rio
export function leitura(e) {
  const subindo = e.tendencia > 0.0015, descendo = e.tendencia < -0.0015;
  if (!e.choveu) return 'Sem chuva. O rio corre no nível normal, de montante para jusante.';
  if (e.tipo === 'forte') return subindo && e.nivelAfluentes > e.nivelRio + 0.25
    ? 'Chove forte. Os afluentes sobem primeiro; o rio principal responde depois.'
    : subindo ? 'Chove forte. O rio principal está subindo.' : 'Chuva forte e prolongada. Observe a planície ao lado do rio.';
  if (subindo && e.tipo !== 'forte' && (e.afluentes > e.rio + 0.01) && e.encosta < e.afluentes + 0.05) {
    return e.tipo === 'nenhuma'
      ? 'A chuva parou, mas o rio ainda sobe. A água das encostas e dos afluentes continua chegando.'
      : 'A chuva está fraca e o rio sobe: ainda chega água das encostas e dos afluentes.';
  }
  if (e.tipo === 'leve') return subindo ? 'Chuva leve. Parte da água infiltra e parte escoa pelas encostas.' : 'Chuva leve. Muita água infiltra no solo.';
  if (descendo) return 'O rio está baixando aos poucos.';
  return e.rio > 0.03 ? 'A água que resta ainda escoa pela bacia.' : 'O rio voltou ao nível normal. O solo ainda guarda umidade.';
}
