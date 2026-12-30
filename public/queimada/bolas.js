// Catálogo das bolas: o que cada uma faz, como se move e como é desenhada.
// voo multiplica o tempo de voo; janela é a tolerância para agarrar, em ms (para mais e para menos);
// folga é o quanto o corpo "cresce" na hora de julgar o desvio.
const PADRAO = { voo: 1, janela: 90, folga: 0.12, gemea: 0, cor: '#FFC233' };
const CATALOGO = {
  minha:    { nome: 'Sua bola', texto: 'Reta e sem truque. Nunca precisa recarregar.' },
  foguete:  { nome: 'Foguete', texto: 'A mais rápida de todas, mas um pouco mais fácil de agarrar.', voo: 0.72, janela: 110, cor: '#6FC3FF' },
  fantasma: { nome: 'Fantasma', texto: 'Some no meio do caminho e volta em cima da hora.', cor: '#D9F5EE' },
  ioio:     { nome: 'Ioiô', texto: 'Dispara, freia na cara do adversário e só então chega.', voo: 1.15, cor: '#D59BFF' },
  raio:     { nome: 'Raio', texto: 'Vem em zigue-zague pela tela.', cor: '#FFE14A' },
  chumbo:   { nome: 'Chumbo', texto: 'Lenta, mas quase impossível de agarrar. O melhor é desviar.', voo: 1.25, janela: 45, cor: '#C7D0D6' },
  gemeas:   { nome: 'Gêmeas', texto: 'São duas. Para agarrar é preciso acertar os dois toques.', voo: 1.1, gemea: 300, cor: '#C8F04B' },
  bumerangue: { nome: 'Bumerangue', texto: 'Se o outro desviar, ela volta para a sua mão.', voo: 1.1, volta: true, cor: '#FFB26B' },
  cacto:    { nome: 'Cacto', texto: 'Não pode ser agarrada: quem encostar se queima. Só dá para desviar.', voo: 1.25, espinho: true, cor: '#7BE07F' },
  camaleao: { nome: 'Camaleão', texto: 'Vem disfarçada de outra bola e só se revela no fim.', disfarce: true, cor: '#8FE3C0' },
  ima:      { nome: 'Ímã', texto: 'Puxa para o corpo: um passo curto não basta para desviar.', voo: 1.1, folga: 0.55, cor: '#FF7A8A' },
};
export const BOLAS = Object.fromEntries(Object.entries(CATALOGO).map(([id, b]) => [id, { ...PADRAO, ...b, id }]));
export const ESPECIAIS = Object.keys(BOLAS).filter(id => id !== 'minha');
export const NA_MAO = 3;
export const RECARGA = 2; // arremessos de espera depois de usar uma especial

const entre = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// Como a defesa vê a bola na fração f do voo. Em f = 1 toda bola enche o círculo, no centro.
// lado: para onde a curva abre na tela (-1 esquerda, 1 direita).
export function trajeto(id, f, lado = 0) {
  const p = { escala: f * f, dx: 0, dy: 0, alfa: 1 };
  if (id === 'foguete') p.escala = f ** 3;
  if (id === 'fantasma') p.alfa = f < 0.5 ? 1 - entre(0.3, 0.42, f) : entre(0.82, 0.94, f);
  if (id === 'ioio') p.escala = f < 0.4 ? 0.72 * (f / 0.4) ** 1.5 : f < 0.75 ? 0.72 - 0.14 * Math.sin((f - 0.4) / 0.35 * Math.PI) : 0.72 + 0.28 * ((f - 0.75) / 0.25);
  if (id === 'raio') { const v = f * 5, onda = 4 * Math.abs(v / 2 - Math.floor(v / 2 + 0.5)) - 1; p.dx = onda * 0.95 * Math.min(1, f * 4) * Math.max(0, 1 - f) ** 0.6; }
  if (f > 1) p.escala = f * f;
  if (lado && f < 1) p.dx += lado * Math.sin(f * Math.PI) * 1.05;
  return p;
}

// ---------- visual da bola do jogador ----------
export const CORES = ['#E4472B', '#FF8A1F', '#FFC233', '#3FB65F', '#1FA7A0', '#2F6FE0', '#7B4BD6', '#EE5C9A', '#F4EBD3', '#1C1F24'];
export const ESTAMPAS = { lisa: 'Lisa', gomos: 'Gomos', listras: 'Listras', estrela: 'Estrela', xadrez: 'Xadrez', chama: 'Chama', sorriso: 'Sorriso', brasil: 'Brasil', coracao: 'Coração',
  pixel: 'Pixel', camuflada: 'Camuflada', olho: 'Olhão', caveira: 'Caveira', galaxia: 'Galáxia' };
export const RASTROS = { sombra: 'Sombra', fogo: 'Fogo', gelo: 'Gelo', coracoes: 'Corações', estrelas: 'Estrelas', grana: 'Grana', arcoiris: 'Arco-íris' };
export const FANTASIAS = { nenhuma: 'Nenhuma', bone: 'Boné', gato: 'Gato', palha: 'Chapéu de palha', chifres: 'Chifrinho', oculos: 'Óculos de brabo', aureola: 'Auréola', tubarao: 'Tubarão', coroa: 'Coroa' };
// Pontos para liberar. O que não está aqui já começa liberado.
export const PRECO = { caveira: 100, olho: 100, galaxia: 300, estrelas: 100, grana: 300, arcoiris: 700, oculos: 100, aureola: 300, tubarao: 700, coroa: 1500, noite: 100, ouro: 700 };
export const TEMAS = { quadra: 'Quadra', praia: 'Praia', terrao: 'Terrão', noite: 'Neon', ouro: 'Ouro' };
export const PELES = ['#F6D0B0', '#E9B48A', '#C98D62', '#8A5533', '#5E3A24'];
export const CABELOS = ['#17120F', '#7A4A24', '#D9A441', '#C4501F', '#D8D4CC'];
export const VISUAL_INICIAL = { cor: CORES[0], cor2: CORES[2], estampa: 'gomos', letras: '', rastro: 'sombra', fantasia: 'nenhuma', pele: PELES[2], cabelo: CABELOS[0] };

// Vem do outro celular, então só passa o que estiver nas listas.
export function limparVisual(v) {
  v = v && typeof v === 'object' ? v : {};
  return {
    cor: CORES.includes(v.cor) ? v.cor : VISUAL_INICIAL.cor,
    cor2: CORES.includes(v.cor2) ? v.cor2 : VISUAL_INICIAL.cor2,
    estampa: Object.hasOwn(ESTAMPAS, v.estampa) ? v.estampa : 'gomos',
    rastro: Object.hasOwn(RASTROS, v.rastro) ? v.rastro : 'sombra',
    fantasia: Object.hasOwn(FANTASIAS, v.fantasia) ? v.fantasia : 'nenhuma',
    pele: PELES.includes(v.pele) ? v.pele : VISUAL_INICIAL.pele,
    cabelo: CABELOS.includes(v.cabelo) ? v.cabelo : VISUAL_INICIAL.cabelo,
    letras: String(v.letras ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2),
  };
}
export function limparMao(m) {
  const ok = [...new Set(Array.isArray(m) ? m : [])].filter(id => ESPECIAIS.includes(id)).slice(0, NA_MAO);
  return ok.length === NA_MAO ? ok : ['foguete', 'fantasma', 'gemeas'];
}

// ---------- desenho (cada bola é pintada uma vez e reaproveitada) ----------
const T = 256, C = T / 2;
const prontas = new Map();
export function imagem(id, visual) {
  const chave = id === 'minha' ? JSON.stringify(visual) : id;
  if (!prontas.has(chave)) {
    if (prontas.size > 40) prontas.clear();
    prontas.set(chave, pintar(id, visual));
  }
  return prontas.get(chave);
}

function estrela(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fill();
}

export function coracao(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.6, y - r * .1, x - r * .8, y - r * 1.2, x, y - r * .4);
  g.bezierCurveTo(x + r * .8, y - r * 1.2, x + r * 1.6, y - r * .1, x, y + r); g.fill();
}

// Fantasia na cabeça de quem está na câmera. x, y é o topo da cabeça e q a largura dela.
export function vestir(g, id, x, y, q) {
  if (id === 'nenhuma' || !Object.hasOwn(FANTASIAS, id)) return;
  g.save(); g.translate(x, y); g.scale(q / 100, q / 100);
  g.lineJoin = g.lineCap = 'round'; g.lineWidth = 6; g.strokeStyle = '#15100E';
  const forma = (cor, pontos) => { g.fillStyle = cor; g.beginPath(); pontos.forEach(p => p.length === 2 ? g.lineTo(...p) : g.quadraticCurveTo(...p)); g.closePath(); g.fill(); g.stroke(); };
  const oval = (cor, ox, oy, a, b) => { g.fillStyle = cor; g.beginPath(); g.ellipse(ox, oy, a, b, 0, 0, 7); g.fill(); g.stroke(); };
  if (id === 'coroa') { forma('#FFC233', [[-58, 18], [-66, -50], [-32, -20], [0, -68], [32, -20], [66, -50], [58, 18]]); for (const [cx, c] of [[-34, '#E4472B'], [0, '#2F6FE0'], [34, '#E4472B']]) oval(c, cx, 2, 9, 9); }
  if (id === 'bone') { forma('#E4472B', [[-58, 22], [-60, -48, 0, -50], [60, -48, 58, 22]]); forma('#B02F18', [[-20, 14], [60, 8, 112, 30], [50, 34, -20, 26]]); oval('#F4EBD3', 0, -46, 7, 6); }
  if (id === 'palha') { oval('#D9A441', 0, 14, 116, 20); forma('#E9BE62', [[-52, 12], [-50, -58, 0, -58], [50, -58, 52, 12]]); forma('#E4472B', [[-53, 10], [-54, -10], [54, -10], [53, 10]]); }
  if (id === 'gato') for (const l of [-1, 1]) { forma('#1C1F24', [[l * 14, 4], [l * 58, -64], [l * 66, 28]]); forma('#EE5C9A', [[l * 32, 0], [l * 54, -38], [l * 58, 14]]); }
  if (id === 'chifres') for (const l of [-1, 1]) forma('#D92B45', [[l * 16, 14], [l * 26, -34, l * 78, -62], [l * 74, -6, l * 52, 24]]);
  if (id === 'aureola') { g.lineWidth = 24; g.beginPath(); g.ellipse(0, -44, 60, 16, 0, 0, 7); g.stroke(); g.lineWidth = 13; g.strokeStyle = '#FFE14A'; g.stroke(); }
  if (id === 'oculos') { forma('#15100E', [[-66, 52], [66, 52], [66, 64], [58, 88], [16, 88], [6, 64], [-6, 64], [-16, 88], [-58, 88], [-66, 64]]); g.fillStyle = '#fff'; g.fillRect(-50, 60, 14, 7); g.fillRect(22, 60, 14, 7); }
  if (id === 'tubarao') { forma('#6B8CA6', [[-70, 40], [-74, -40, -10, -52], [4, -108], [34, -48], [78, -34, 70, 40]]); for (let i = 0; i < 6; i++) forma('#fff', [[-60 + i * 20, 30], [-50 + i * 20, 52], [-40 + i * 20, 30]]); oval('#fff', -36, -6, 11, 11); oval('#fff', 36, -6, 11, 11); g.fillStyle = '#15100E'; for (const l of [-1, 1]) { g.beginPath(); g.arc(l * 34, -5, 5, 0, 7); g.fill(); } }
  g.restore();
}

function pintar(id, v) {
  const tela = document.createElement('canvas'); tela.width = tela.height = T;
  const g = tela.getContext('2d');
  g.beginPath(); g.arc(C, C, C - 2, 0, 7); g.clip();
  const fundo = cor => { g.fillStyle = cor; g.fillRect(0, 0, T, T); };
  g.lineJoin = g.lineCap = 'round';

  if (id === 'minha') {
    fundo(v.cor); g.fillStyle = g.strokeStyle = v.cor2;
    if (v.estampa === 'gomos') { g.lineWidth = 11; for (const x of [-60, T + 60]) { g.beginPath(); g.arc(x, C, 130, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(0, C); g.lineTo(T, C); g.stroke(); }
    if (v.estampa === 'listras') { g.save(); g.translate(C, C); g.rotate(-0.5); for (let y = -150; y < 150; y += 56) g.fillRect(-150, y, 300, 28); g.restore(); }
    if (v.estampa === 'estrela') estrela(g, C, C + 4, 96);
    if (v.estampa === 'xadrez') for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) g.fillRect(i * 43, j * 43, 43, 43);
    if (v.estampa === 'chama') { g.beginPath(); g.moveTo(0, T); g.lineTo(0, 150); for (const [x, y] of [[36, 70], [66, 140], [104, 24], [138, 130], [176, 52], [204, 140], [236, 84], [256, 150]]) g.lineTo(x, y); g.lineTo(T, T); g.fill(); }
    if (v.estampa === 'coracao') coracao(g, C, C + 8, 92);
    if (v.estampa === 'brasil') { g.beginPath(); g.moveTo(C, 40); g.lineTo(238, C); g.lineTo(C, 216); g.lineTo(18, C); g.fill(); g.fillStyle = '#2F6FE0'; g.beginPath(); g.arc(C, C, 48, 0, 7); g.fill(); }
    if (v.estampa === 'sorriso') { g.fillStyle = '#1C1F24'; for (const x of [90, 166]) { g.beginPath(); g.ellipse(x, 100, 13, 21, 0, 0, 7); g.fill(); } g.strokeStyle = '#1C1F24'; g.lineWidth = 14; g.beginPath(); g.arc(C, 130, 62, .25, Math.PI - .25); g.stroke(); }
    if (v.estampa === 'pixel') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i * 7 + j * 5 + i * j) % 3 === 0) g.fillRect(i * 32, j * 32, 32, 32);
    if (v.estampa === 'camuflada') for (const [x, y, a, b, q] of [[60, 60, 58, 30, .4], [180, 50, 46, 26, -.5], [120, 130, 64, 28, .2], [40, 180, 50, 30, -.6], [200, 160, 48, 34, .8], [130, 225, 60, 24, 0]]) { g.beginPath(); g.ellipse(x, y, a, b, q, 0, 7); g.fill(); }
    if (v.estampa === 'olho') { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(C, C, 108, 78, 0, 0, 7); g.fill(); g.fillStyle = v.cor2; g.beginPath(); g.arc(C, C, 56, 0, 7); g.fill(); g.fillStyle = '#1C1F24'; g.beginPath(); g.ellipse(C, C, 15, 46, 0, 0, 7); g.fill(); }
    if (v.estampa === 'caveira') { g.beginPath(); g.arc(C, 112, 74, 0, 7); g.fill(); g.fillRect(84, 150, 88, 58); g.fillStyle = v.cor; for (const x of [98, 158]) { g.beginPath(); g.arc(x, 116, 22, 0, 7); g.fill(); } g.beginPath(); g.moveTo(C, 138); g.lineTo(C - 12, 162); g.lineTo(C + 12, 162); g.fill(); for (const x of [104, 124, 144]) g.fillRect(x, 180, 8, 28); }
    if (v.estampa === 'galaxia') { const n = g.createRadialGradient(C, C, 6, C, C, 120); n.addColorStop(0, '#fff'); n.addColorStop(.2, v.cor2); n.addColorStop(1, 'transparent'); g.save(); g.translate(C, C); g.rotate(-.5); g.scale(1, .42); g.translate(-C, -C); g.fillStyle = n; g.fillRect(-60, -160, 380, 580); g.restore(); g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 97) % 250, (i * 61 + 20) % 250, 1.5 + i % 3, 0, 7); g.fill(); } }
    if (v.letras) {
      g.font = `${v.letras.length > 1 ? 112 : 140}px Bungee, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 22; g.strokeStyle = v.cor === '#1C1F24' ? '#F4EBD3' : '#1C1F24'; g.fillStyle = v.cor === '#1C1F24' ? '#1C1F24' : '#fff';
      g.strokeText(v.letras, C, C + 8); g.fillText(v.letras, C, C + 8);
    }
  }
  if (id === 'foguete') {
    fundo('#17387E'); g.fillStyle = '#FF8A1F'; g.beginPath(); g.moveTo(40, T); g.lineTo(C, 150); g.lineTo(T - 40, T); g.fill();
    g.fillStyle = '#FFE14A'; g.beginPath(); g.moveTo(84, T); g.lineTo(C, 180); g.lineTo(T - 84, T); g.fill();
    g.fillStyle = '#F4EBD3'; g.beginPath(); g.moveTo(C, 22); g.quadraticCurveTo(188, 92, 164, 176); g.lineTo(92, 176); g.quadraticCurveTo(68, 92, C, 22); g.fill();
    g.fillStyle = '#6FC3FF'; g.beginPath(); g.arc(C, 104, 21, 0, 7); g.fill();
  }
  if (id === 'fantasma') {
    fundo('#D9F5EE'); g.fillStyle = '#23404A';
    for (const x of [90, 166]) { g.beginPath(); g.ellipse(x, 108, 19, 29, 0, 0, 7); g.fill(); }
    g.beginPath(); g.ellipse(C, 178, 24, 31, 0, 0, 7); g.fill();
  }
  if (id === 'ioio') {
    fundo('#6B2FB3'); g.strokeStyle = '#F1D6FF'; g.lineWidth = 17; g.beginPath();
    for (let a = 0; a < 19; a += 0.1) g.lineTo(C + Math.cos(a) * a * 6.4, C + Math.sin(a) * a * 6.4);
    g.stroke();
  }
  if (id === 'raio') {
    fundo('#1C1F24'); g.fillStyle = '#FFE14A'; g.beginPath();
    for (const [x, y] of [[156, 14], [62, 142], [118, 142], [94, 244], [196, 104], [138, 104]]) g.lineTo(x, y);
    g.fill();
  }
  if (id === 'chumbo') {
    fundo('#66717A'); g.fillStyle = '#3E474E'; g.fillRect(0, 100, T, 56);
    g.fillStyle = '#C7D0D6'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(28 + i * 50, C, 10, 0, 7); g.fill(); }
  }
  if (id === 'gemeas') {
    fundo('#A9D62F'); g.strokeStyle = '#F8FFE2'; g.lineWidth = 15;
    for (const x of [-36, T + 36]) { g.beginPath(); g.arc(x, C, 112, 0, 7); g.stroke(); }
  }
  if (id === 'bumerangue') {
    fundo('#0F6B66'); g.strokeStyle = '#FFB26B'; g.lineWidth = 44; g.beginPath(); g.moveTo(58, 190); g.quadraticCurveTo(74, 62, 204, 66); g.stroke();
    g.strokeStyle = '#E4472B'; g.lineWidth = 10; for (const [x, y, a, b] of [[40, 168, 78, 174], [180, 46, 184, 88]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); }
  }
  if (id === 'cacto') {
    fundo('#2F9447'); g.strokeStyle = '#1C6A31'; g.lineWidth = 9; for (const q of [36, 82]) { g.beginPath(); g.ellipse(C, C, q, 126, 0, 0, 7); g.stroke(); }
    g.strokeStyle = '#F4EBD3'; g.lineWidth = 6; for (let i = 0; i < 22; i++) { const x = 30 + (i * 53) % 200, y = 26 + (i * 37) % 206; g.beginPath(); g.moveTo(x - 7, y - 7); g.lineTo(x + 7, y + 7); g.moveTo(x + 7, y - 7); g.lineTo(x - 7, y + 7); g.stroke(); }
  }
  if (id === 'camaleao') {
    fundo('#45C08A'); g.fillStyle = '#FFC233'; for (const [x, y, q] of [[60, 180, 26], [200, 196, 20], [128, 214, 18], [36, 116, 15]]) { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); }
    for (const x of [86, 174]) { g.fillStyle = '#F4EBD3'; g.beginPath(); g.arc(x, 100, 38, 0, 7); g.fill(); g.fillStyle = '#1C1F24'; g.beginPath(); g.arc(x + (x < C ? -12 : 14), 100, 14, 0, 7); g.fill(); }
  }
  if (id === 'ima') {
    fundo('#F4EBD3'); g.lineCap = 'butt'; g.lineWidth = 52;
    g.strokeStyle = '#D92B45'; g.beginPath(); g.moveTo(74, 176); g.lineTo(74, 116); g.arc(C, 116, 54, Math.PI, 0); g.lineTo(182, 176); g.stroke();
    g.strokeStyle = '#1C1F24'; g.beginPath(); g.moveTo(74, 172); g.lineTo(74, 214); g.moveTo(182, 172); g.lineTo(182, 214); g.stroke();
  }
  // volume
  const luz = g.createRadialGradient(88, 74, 8, C, C, C);
  luz.addColorStop(0, 'rgba(255,255,255,.55)'); luz.addColorStop(.35, 'rgba(255,255,255,.06)'); luz.addColorStop(.7, 'rgba(0,0,0,.06)'); luz.addColorStop(1, 'rgba(0,0,0,.5)');
  g.fillStyle = luz; g.fillRect(0, 0, T, T);
  return tela;
}
