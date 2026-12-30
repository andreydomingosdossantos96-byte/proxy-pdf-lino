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
  ima:      { nome: 'Ímã', texto: 'Puxa para o corpo: um passo curto não basta para desviar.', voo: 1.1, folga: 0.55, cor: '#FF7A8A' },
};
export const BOLAS = Object.fromEntries(Object.entries(CATALOGO).map(([id, b]) => [id, { ...PADRAO, ...b, id }]));
export const ESPECIAIS = Object.keys(BOLAS).filter(id => id !== 'minha');
export const NA_MAO = 3;
export const RECARGA = 2; // arremessos de espera depois de usar uma especial

const entre = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));

// Como a defesa vê a bola na fração f do voo. Em f = 1 toda bola enche o círculo, no centro.
export function trajeto(id, f) {
  const p = { escala: f * f, dx: 0, dy: 0, alfa: 1 };
  if (id === 'foguete') p.escala = f ** 3;
  if (id === 'fantasma') p.alfa = f < 0.5 ? 1 - entre(0.3, 0.42, f) : entre(0.82, 0.94, f);
  if (id === 'ioio') p.escala = f < 0.4 ? 0.72 * (f / 0.4) ** 1.5 : f < 0.75 ? 0.72 - 0.14 * Math.sin((f - 0.4) / 0.35 * Math.PI) : 0.72 + 0.28 * ((f - 0.75) / 0.25);
  if (id === 'raio') { const v = f * 5, onda = 4 * Math.abs(v / 2 - Math.floor(v / 2 + 0.5)) - 1; p.dx = onda * 0.95 * Math.min(1, f * 4) * Math.max(0, 1 - f) ** 0.6; }
  if (f > 1) p.escala = f * f;
  return p;
}

// ---------- visual da bola do jogador ----------
export const CORES = ['#E4472B', '#FF8A1F', '#FFC233', '#3FB65F', '#1FA7A0', '#2F6FE0', '#7B4BD6', '#EE5C9A', '#F4EBD3', '#1C1F24'];
export const ESTAMPAS = { lisa: 'Lisa', gomos: 'Gomos', listras: 'Listras', estrela: 'Estrela', xadrez: 'Xadrez', chama: 'Chama' };
export const VISUAL_INICIAL = { cor: CORES[0], cor2: CORES[2], estampa: 'gomos', letras: '' };

// Vem do outro celular, então só passa o que estiver nas listas.
export function limparVisual(v) {
  v = v && typeof v === 'object' ? v : {};
  return {
    cor: CORES.includes(v.cor) ? v.cor : VISUAL_INICIAL.cor,
    cor2: CORES.includes(v.cor2) ? v.cor2 : VISUAL_INICIAL.cor2,
    estampa: Object.hasOwn(ESTAMPAS, v.estampa) ? v.estampa : 'gomos',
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
