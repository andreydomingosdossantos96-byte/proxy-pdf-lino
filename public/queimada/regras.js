// Regras do jogo e matemática da mira. Sem tela e sem rede, para poder testar.
export const VIDAS = 3;
export const ROUNDS_PARA_VENCER = 2;
export const PERFEITA = 35;         // ms: agarrou em cima da hora, próxima bola sai turbinada
export const VOO_LENTO = 950;
export const VOO_RAPIDO = 640;
export const VOO_MINIMO = 500;      // abaixo disso não dá tempo de dar um passo
export const CARGA = 380;           // ms segurando o botão para sair rápida
export const TEMPO_COM_A_BOLA = 7000;
export const FIM_DA_FINTA = 0.9;    // fração do voo em que a finta se desfaz
export const CASTIGO_FINTA = 3000;

// Cada bola do round sai 6% mais rápida que a anterior, até 40%.
export const ritmoDe = n => Math.max(0.6, 1 - 0.06 * n);

// Roleta: a partir do segundo round vale uma regra diferente.
export const MODOS = {
  normal: { nome: 'Valendo', texto: 'Sem regra especial' },
  subita: { nome: 'Morte súbita', texto: 'Uma vida para cada um', fala: 'subita' },
  correria: { nome: 'Correria', texto: 'Já começa acelerado', fala: 'correria' },
  sorteio: { nome: 'Sorteio', texto: 'A bola sai aleatória', fala: 'sorteio' },
  dobro: { nome: 'Moral em dobro', texto: 'A barra enche duas vezes mais rápido', fala: 'dobro' },
};
export const vidasDo = modo => modo === 'subita' ? 1 : VIDAS;
export function sortearModo(atual, sorte) {
  const ids = Object.keys(MODOS).filter(m => m !== 'normal' && m !== atual);
  return ids[Math.min(ids.length - 1, Math.floor(sorte * ids.length))];
}

// Moral: enche com jogada bonita (e um pouco apanhando) e libera a Bola Suprema.
export const MORAL_CHEIA = 100;
export function ganhoMoral(u, eu, modo) {
  const ataque = u.ataque === eu;
  const g = u.tipo === 'agarrou' ? (ataque ? 10 : u.perfeita ? 50 : 35)
    : u.tipo === 'queimou' ? (ataque ? 25 : 15)
    : u.tipo === 'desviou' && !ataque ? (u.raspou ? 30 : 20) : 0;
  return modo === 'dobro' ? g * 2 : g;
}

export function tempoVoo(bola, { carregada, ritmo, turbo }) {
  const ms = (carregada ? VOO_RAPIDO : VOO_LENTO) * bola.voo * ritmoDe(ritmo) * (turbo ? 0.8 : 1);
  return Math.round(Math.max(VOO_MINIMO, ms));
}

// Jogador 0 é quem criou a sala; 1 é quem entrou.
export function novaPartida(numero = 1, seq = 1) {
  return { seq, partida: numero, fase: 'jogo', modo: 'normal', bola: numero % 2 ? 0 : 1, ritmo: 0, turbo: null,
    vidas: [VIDAS, VIDAS], rounds: [0, 0], ultimo: { tipo: 'inicio' } };
}

// Pausa antes da próxima bola.
export const esperaDe = u => u.tipo === 'inicio' ? 4500 : u.round != null ? 3400 : 900;

// tipo: queimou | agarrou | desviou | tempo. Devolve um estado novo.
// extra: perfeita, raspou (desviou por pouco) e suprema (vale 2 vidas para quem errar).
export function aplicar(s, tipo, { perfeita = false, raspou = false, suprema = false } = {}, sorte = Math.random()) {
  if (s.fase !== 'jogo') return s;
  const ataque = s.bola, defesa = 1 - ataque;
  const n = { ...s, seq: s.seq + 1, bola: defesa, vidas: [...s.vidas], rounds: [...s.rounds],
    ritmo: s.ritmo + 1, turbo: tipo === 'agarrou' && perfeita ? defesa : null, ultimo: { tipo, ataque, perfeita, raspou, suprema } };
  const perdeu = tipo === 'queimou' ? defesa : tipo === 'agarrou' ? ataque : null;
  if (perdeu === null) return n;
  n.vidas[perdeu] = Math.max(0, n.vidas[perdeu] - (suprema ? 2 : 1));
  if (n.vidas[perdeu] > 0) return n;
  const venceu = 1 - perdeu;
  n.rounds[venceu]++;
  n.ultimo.round = venceu;
  n.turbo = null;
  if (n.rounds[venceu] >= ROUNDS_PARA_VENCER) { n.fase = 'fim'; n.vencedor = venceu; }
  else {
    n.modo = sortearModo(s.modo, sorte);
    n.vidas = [vidasDo(n.modo), vidasDo(n.modo)];
    n.bola = perdeu;
    n.ritmo = n.modo === 'correria' ? 4 : 0;
  }
  return n;
}

// Em empate de sequência vale a versão de quem criou a sala.
export const deveAdotar = (meu, dele, eleCriouASala) =>
  !meu || dele.seq > meu.seq || (dele.seq === meu.seq && eleCriouASala);

// Situação de quem tenta agarrar. Cada chegada (as Gêmeas têm duas) pede um toque na hora.
export function agarrar(toques, chegadas, janela, t) {
  const erros = toques.map((x, i) => Math.abs(x - chegadas[i]));
  if (erros.some(e => !(e <= janela))) return { fim: true, pegou: false };
  if (toques.length === chegadas.length) return { fim: true, pegou: true, perfeita: erros.every(e => e <= PERFEITA) };
  return { fim: t > chegadas[toques.length] + janela, pegou: false };
}

// ---- mira ----
// Vetores no sistema da câmera em pé: x direita, y cima, a câmera olha para -z.
const G = Math.PI / 180;
export const IDENTIDADE = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// Giro do aparelho (alpha, beta, gamma da especificação W3C) -> matriz aparelho→mundo.
export function matriz(alpha, beta, gamma) {
  const cA = Math.cos(alpha * G), sA = Math.sin(alpha * G);
  const cB = Math.cos(beta * G), sB = Math.sin(beta * G);
  const cC = Math.cos(gamma * G), sC = Math.sin(gamma * G);
  return [
    cA * cC - sA * sB * sC, -sA * cB, cA * sC + sA * sB * cC,
    sA * cC + cA * sB * sC, cA * cB, sA * sC - cA * sB * cC,
    -cB * sC, sB, cB * cC,
  ];
}

// O lado maior da imagem cobre cerca de 65 graus na câmera traseira comum.
export const foco = (w, h) => 0.5 * Math.max(w, h) / Math.tan(32.5 * G);

export function raio(m, x, y, w, h) {
  const v = [x - w / 2, h / 2 - y, -foco(w, h)];
  const t = Math.hypot(...v);
  return [0, 3, 6].map(i => (m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]) / t);
}

export function projetar(m, d, w, h) {
  const c = [0, 1, 2].map(i => m[i] * d[0] + m[i + 3] * d[1] + m[i + 6] * d[2]);
  if (c[2] > -0.05) return null; // está atrás da câmera
  const k = foco(w, h) / -c[2];
  return { x: w / 2 + c[0] * k, y: h / 2 - c[1] * k };
}

export function dentro(p, caixa, folga = 0.12) {
  if (!p) return false;
  const fx = caixa.w * folga, fy = caixa.h * folga;
  return p.x >= caixa.x - fx && p.x <= caixa.x + caixa.w + fx &&
         p.y >= caixa.y - fy && p.y <= caixa.y + caixa.h + fy;
}

// Quanto o celular está tombado para o lado, em graus. No torneio, inclinar é desviar.
export const inclinacao = m => Math.asin(Math.max(-1, Math.min(1, m[6]))) / G;

// ---- patente ----
export const PATENTES = [[0, 'Café com leite'], [100, 'Pereba'], [300, 'Cria'], [700, 'Brabo'], [1500, 'Lenda da rua']];
export const patente = pontos => PATENTES.findLastIndex(([min]) => pontos >= min);
