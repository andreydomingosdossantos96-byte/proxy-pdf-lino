// Torneio da rua: adversários desenhados dentro da câmera, presos ao mundo pelo giroscópio.
import { vestir } from './bolas.js';
import { raio, foco, projetar } from './regras.js';

// pega, desvia, forte, finta e suprema são chances (0 a 1); anda é a velocidade.
export const ADVERSARIOS = [
  { nome: 'Primo Enzo', frase: 'Joga olhando o celular.', pega: .12, desvia: .15, forte: .1, finta: 0, suprema: 0, anda: .6, bolas: ['minha'],
    pele: '#E9B48A', camisa: '#3FB65F', calca: '#2F4A7A', cabelo: '#7A4A24', topo: 'franja' },
  { nome: 'Zé Canela', frase: 'Corre muito e pensa pouco.', pega: .15, desvia: .42, forte: .35, finta: .1, suprema: .05, anda: 1.5, bolas: ['minha', 'raio', 'foguete'],
    pele: '#8A5533', camisa: '#FFC233', calca: '#1C1F24', cabelo: '#17120F', topo: 'faixa' },
  { nome: 'Dona Cida', frase: 'Rainha da finta. Não confie.', pega: .28, desvia: .28, forte: .4, finta: .55, suprema: .08, anda: .8, bolas: ['minha', 'ioio', 'fantasma'],
    pele: '#C98D62', camisa: '#EE5C9A', calca: '#7B4BD6', cabelo: '#D8D4CC', topo: 'coque' },
  { nome: 'Mão de Cola', frase: 'Bola fraca com ele não volta.', pega: .5, desvia: .2, forte: .55, finta: .25, suprema: .1, anda: .9, bolas: ['chumbo', 'gemeas', 'ima', 'minha'],
    pele: '#F0C39C', camisa: '#1FA7A0', calca: '#3E474E', cabelo: '#C4501F', topo: 'bone' },
  { nome: 'O Brabo', frase: 'Ninguém da rua ganhou dele.', pega: .45, desvia: .42, forte: .8, finta: .4, suprema: .18, anda: 1.3, bolas: ['foguete', 'fantasma', 'ioio', 'raio', 'chumbo', 'gemeas', 'ima'],
    pele: '#5E3A24', camisa: '#1C1F24', calca: '#E4472B', cabelo: '#0E0B09', topo: 'oculos' },
  { nome: 'Vó Neide', frase: 'Joga cacto e ainda manda você se agasalhar.', pega: .4, desvia: .4, forte: .6, finta: .5, suprema: .2, curva: .45, anda: 1, bolas: ['cacto', 'camaleao', 'bumerangue', 'ioio'],
    pele: '#D9A27A', camisa: '#7B4BD6', calca: '#EE5C9A', cabelo: '#F4F1EA', topo: 'coque' },
  { nome: 'Robô 3000', frase: 'Reflexo de máquina. Use finta nele.', pega: .62, desvia: .4, forte: .9, finta: .3, suprema: .22, curva: .4, anda: 1.7, bolas: ['chumbo', 'foguete', 'raio', 'gemeas', 'camaleao'],
    pele: '#C7D0D6', camisa: '#66717A', calca: '#3E474E', cabelo: '#66717A', topo: 'antena' },
  { nome: 'O Lendário', frase: 'Dizem que nunca perdeu uma vida.', pega: .6, desvia: .5, forte: .95, finta: .5, suprema: .35, curva: .55, anda: 1.5, bolas: ['foguete', 'fantasma', 'ioio', 'raio', 'chumbo', 'gemeas', 'ima', 'bumerangue', 'cacto', 'camaleao'],
    pele: '#B87A50', camisa: '#FFC233', calca: '#F4EBD3', cabelo: '#1C1F24', topo: 'coroa' },
];

// O Paredão vai ficando pior a cada bola. nivel é atualizado por quem arremessa.
const TODAS = ['minha', 'raio', 'foguete', 'ioio', 'fantasma', 'bumerangue', 'gemeas', 'chumbo', 'camaleao', 'ima', 'cacto'];
export const paredao = () => ({ nome: 'Paredão', anda: 1, pega: 0, desvia: 0, nivel: 0, pressa: true, numero: '',
  get forte() { return Math.min(.9, .1 + this.nivel * .03); }, get finta() { return this.nivel < 6 ? 0 : .22; },
  get suprema() { return this.nivel < 15 ? 0 : .1; }, get curva() { return this.nivel < 9 ? 0 : .4; },
  get bolas() { return TODAS.slice(0, 1 + Math.floor(this.nivel / 3)); },
  pele: '#C96F4A', camisa: '#A8472B', calca: '#6E2C1A', cabelo: '#6E2C1A', topo: 'faixa' });

// Boneco de quem está jogando de longe, montado com as escolhas da pessoa.
export const bonecoDe = ({ nome, visual: v }) => ({ nome, anda: .5, numero: v.letras, pele: v.pele, cabelo: v.cabelo, camisa: v.cor, calca: v.cor2, topo: 'curto', fantasia: v.fantasia });

const G = Math.PI / 180;
let base, comGiro, fuga, tombo = 0, tomboAlvo = 0, tomboT = 0;
// Inclinação que o outro celular avisou. É só para mostrar: quem decide se desviou é o celular dele.
export function tombar(graus) { tomboAlvo = Math.max(-25, Math.min(25, Number(graus) || 0)); }
export function tombado(t) { const dt = Math.min(100, Math.max(0, t - tomboT)); tomboT = t; return tombo += (tomboAlvo - tombo) * (1 - Math.exp(-dt / 70)); }
export function posicionar() { base = null; fuga = null; tombo = tomboAlvo = 0; }
export function fugir(atraso) { fuga = { t: performance.now() + atraso, lado: Math.random() < .5 ? -1 : 1 }; }

function angulo(adv, t, parado) {
  const s = t / 1000 * adv.anda;
  let a = 11 * Math.sin(s * .9) + 5 * Math.sin(s * 2.3 + 1);
  if (fuga) { const x = (t - fuga.t) / 1000; if (x > 0 && x < 1.3) a += fuga.lado * 17 * Math.min(1, x / .2) * (x > .8 ? 1 - (x - .8) / .5 : 1); }
  if (!parado) a += tombo * .7;
  return a * G;
}
// Direção do adversário no mundo. Sem giroscópio, fica na frente da câmera.
export function direcao(adv, m, temGiro, w, h, t = performance.now(), parado = false) {
  // zero é uma direção válida, por isso não basta testar !base
  if (!Number.isFinite(base) || comGiro !== temGiro) { comGiro = temGiro; const d = raio(m, w / 2, h / 2, w, h); base = temGiro ? Math.atan2(d[0], d[1]) : 0; }
  const a = base + angulo(adv, t, parado);
  return temGiro ? [Math.sin(a), Math.cos(a), -.06] : [Math.sin(a), -.06, -Math.cos(a)];
}
export function caixa(adv, m, temGiro, w, h, t, parado) {
  const p = projetar(m, direcao(adv, m, temGiro, w, h, t, parado), w, h);
  if (!p) return null;
  const alt = foco(w, h) * .48, larg = alt * .34;
  return { x: p.x - larg / 2, y: p.y - alt / 2, w: larg, h: alt };
}

// x, y é o centro do corpo e h a altura, em pixels da tela.
export function desenhar(g, adv, x, y, h, t, { bola, fuiBem, inclina = 0 } = {}) {
  const u = h / 100, passo = Math.sin(t / 1000 * adv.anda * 7), pula = fuiBem ? -Math.abs(Math.sin(t / 110)) * 7 : 0;
  g.save(); g.translate(x, y); g.scale(u, u);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, 50, 19, 4, 0, 0, 7); g.fill();
  g.translate(0, pula + Math.abs(passo) * -1.2); g.rotate(inclina);
  g.lineCap = g.lineJoin = 'round';
  const traço = (pts, larg, cor) => { for (const [l, c] of [[larg + 3.4, '#15100E'], [larg, cor]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.stroke(); } };
  const circulo = (cx, cy, r, cor) => { g.fillStyle = cor; g.strokeStyle = '#15100E'; g.lineWidth = 1.7; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.stroke(); };
  // pernas e tênis
  for (const l of [-1, 1]) { const pe = l * 9 + passo * l * 3; traço([[l * 5, 12], [l * 7, 28], [pe, 45]], 7.5, adv.calca); traço([[pe - 1, 48], [pe + l * 4, 48]], 5, '#F4EBD3'); }
  // braços
  const maos = fuiBem ? [[-20, -34], [20, -34]] : bola ? [[-8, -4], [9, -4]] : [[-21, 2 + passo * 4], [21, 2 - passo * 4]];
  const braco = i => { const l = i ? 1 : -1; traço([[l * 11, -14], [l * 18, fuiBem ? -20 : -2], maos[i]], 5.5, adv.pele); };
  if (!bola) { braco(0); braco(1); }
  // tronco
  g.fillStyle = adv.camisa; g.strokeStyle = '#15100E'; g.lineWidth = 1.7;
  g.beginPath(); g.moveTo(-13, -17); g.quadraticCurveTo(0, -22, 13, -17); g.lineTo(11, 15); g.lineTo(-11, 15); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '11px Bungee, sans-serif'; g.textAlign = 'center'; g.fillText(adv.numero ?? String(ADVERSARIOS.indexOf(adv) + 1), 0, 2);
  if (bola) { braco(0); braco(1); g.drawImage(bola, -8, -12, 16, 16); }
  // cabeça
  const cy = -33;
  if (adv.topo === 'coque') circulo(0, cy - 15, 6, adv.cabelo);
  circulo(0, cy, 13, adv.pele);
  g.save(); g.beginPath(); g.arc(0, cy, 12.2, 0, 7); g.clip(); g.fillStyle = adv.cabelo;
  if (adv.topo === 'franja') { g.beginPath(); g.moveTo(-14, cy - 14); g.lineTo(14, cy - 14); g.lineTo(13, cy - 1); g.lineTo(5, cy - 6); g.lineTo(-1, cy - 2); g.lineTo(-7, cy - 6); g.lineTo(-13, cy); g.fill(); }
  else g.fillRect(-14, cy - 14, 28, adv.topo === 'coque' ? 8 : 6.5);
  if (adv.topo === 'faixa') { g.fillStyle = '#E4472B'; g.fillRect(-14, cy - 8, 28, 4.5); }
  if (adv.topo === 'bone') { g.fillStyle = '#2F6FE0'; g.fillRect(-14, cy - 14, 28, 9); }
  g.restore();
  if (adv.topo === 'bone') traço([[-3, cy - 5], [16, cy - 5]], 2.4, '#2F6FE0');
  if (adv.fantasia) vestir(g, adv.fantasia, 0, cy - 11, 24);
  if (adv.topo === 'coroa') vestir(g, 'coroa', 0, cy - 11, 20);
  if (adv.topo === 'antena') { traço([[0, cy - 13], [0, cy - 21]], 1.6, '#C7D0D6'); circulo(0, cy - 23, 3, '#E4472B'); }
  g.fillStyle = '#15100E';
  if (adv.topo === 'oculos') { g.fillRect(-11, cy - 4, 22, 2); for (const l of [-1, 1]) { g.beginPath(); g.ellipse(l * 5.5, cy - 1, 4.6, 3.6, 0, 0, 7); g.fill(); } }
  else for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 4.6, cy, 1.7, 0, 7); g.fill(); }
  g.strokeStyle = '#15100E'; g.lineWidth = 1.6; g.beginPath();
  if (fuiBem) g.arc(0, cy + 4, 4.5, .15, Math.PI - .15); else { g.moveTo(-3, cy + 6.5); g.lineTo(3.5, cy + 5.8); }
  g.stroke();
  g.restore();
}
