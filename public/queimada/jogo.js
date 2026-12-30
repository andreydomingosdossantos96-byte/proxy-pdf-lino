import * as R from './regras.js';
import * as B from './bolas.js';
import * as V from './visao.js';
import { abrirCanal, abrirTreino, meuId } from './rede.js';

const $ = id => document.getElementById(id);
const agora = () => performance.now();
const { visao, video } = V;

let canal, codigo, eu = 0, rival, estado, treino = false;
let liberaEm = 0, prazo = 0;       // quando posso arremessar e até quando
let minha, dele;                   // bola que joguei / bola que vem na minha direção
let castigo = 0, fintou = false, carga = 0;
let escolhida = 'minha', recarga = {}, conta;  // bola selecionada, espera das especiais, números da partida
let ultimoSinal = 0, queroRevanche = false, eleQuer = false;
const ler = (chave, padrao) => { try { return JSON.parse(localStorage[chave]) ?? padrao; } catch { return padrao; } };
const gravar = (chave, v) => { try { localStorage[chave] = JSON.stringify(v); } catch {} };
let visual = B.limparVisual(ler('queimadaVisual')), mao = B.limparMao(ler('queimadaMao'));
let sessao = 0;                    // invalida esperas de uma sala que já foi fechada

// ---------- som e vibração ----------
let audio;
function som(de, ate, dur, tipo = 'sine', vol = 0.25) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = tipo; o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
}
const sons = {
  arremesso: () => som(220, 700, .18, 'triangle'), pancada: () => som(170, 45, .35, 'square', .3),
  agarrou: () => { som(500, 900, .12); setTimeout(() => som(800, 1300, .18), 90); },
  perfeita: () => [660, 880, 1320].forEach((f, i) => setTimeout(() => som(f, f * 1.05, .16, 'triangle'), i * 70)),
  nada: () => som(300, 200, .12, 'triangle', .12), apito: () => som(1900, 2100, .3, 'square', .08),
};
const vibrar = p => navigator.vibrate?.(p);

// ---------- telas ----------
function mostrar(qual) {
  for (const id of ['inicio', 'vestiario', 'espera', 'jogo', 'fim']) $(id).hidden = id !== qual && !(qual === 'fim' && id === 'jogo');
}
function erro(texto) { $('erro').textContent = texto; $('erro').hidden = !texto; }
let recadoAte = 0, recadoAtual = '';
function recado(grande, pequeno = '', dura = 1500) {
  recadoAte = agora() + dura;
  if (recadoAtual === grande + '|' + pequeno) return;
  recadoAtual = grande + '|' + pequeno;
  const el = $('recado');
  el.textContent = grande;
  if (pequeno) { const s = document.createElement('small'); s.textContent = pequeno; el.append(s); }
}
// Só mexe na página quando o valor muda: escrever a cada quadro trava celular fraco.
const ultimos = {};
function mudou(chave, v) { if (ultimos[chave] === v) return false; ultimos[chave] = v; return true; }
function vidas(el, n) {
  el.innerHTML = Array.from({ length: R.VIDAS }, (_, i) => `<i class="${i < n ? '' : 'foi'}"></i>`).join('');
  el.setAttribute('aria-label', n + ' vidas');
}

// ---------- entrada ----------
const meuNome = () => $('nome').value.trim().slice(0, 12) || 'Jogador';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const sortear = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), n => LETRAS[n % LETRAS.length]).join('');
const pausa = ms => new Promise(r => setTimeout(r, ms));

async function preparar(modo) {
  const s = ++sessao;
  erro('');
  try { localStorage.queimadaNome = meuNome(); } catch {}
  audio ||= window.AudioContext && new AudioContext();
  audio?.resume();
  $('salaCodigo').hidden = $('convidar').hidden = true;
  $('esperaTitulo').textContent = 'Preparando a câmera';
  $('esperaTexto').textContent = 'Na primeira vez baixa uns 20 MB. Se puder, use o Wi-Fi.';
  mostrar('espera');
  try {
    await V.ligarGiro();       // precisa ser o primeiro pedido depois do toque
    await V.ligarCamera();
    navigator.wakeLock?.request('screen').catch(() => {});
    await V.carregarDetector();
    if (s !== sessao) return;
    V.rodarDeteccao();
    if (modo === 'treino') return comecarTreino();
    eu = modo === 'criar' ? 0 : 1;
    codigo = modo === 'criar' ? sortear() : $('codigo').value.trim().toUpperCase();
    const c = await abrirCanal(codigo, receber);
    if (s !== sessao) return c.fechar();
    canal = c;
    $('salaCodigo').textContent = codigo;
    $('salaCodigo').hidden = false;
    if (eu === 0) {
      $('esperaTitulo').textContent = 'Chame o adversário';
      $('esperaTexto').textContent = 'Ele abre o link ou digita este código:';
      $('convidar').hidden = false;
      return;
    }
    $('esperaTitulo').textContent = 'Entrando na sala';
    $('esperaTexto').textContent = '';
    for (let i = 0; !rival && s === sessao; i++) {
      canal.enviar({ t: 'oi', nome: meuNome() });
      if (i === 7) $('esperaTexto').textContent = 'Ninguém respondeu ainda. Confira o código e se a outra pessoa está com a sala aberta.';
      await pausa(1000);
    }
  } catch (e) {
    if (s !== sessao) return;
    console.error(e);
    sair();
    erro(e.name === 'NotAllowedError' ? 'Sem a câmera não dá para jogar. Libere a câmera para este site nas configurações do navegador e tente de novo.'
      : e.name === 'NotFoundError' || e.message === 'sem-camera' ? 'Não achei a câmera. Se abriu pelo Instagram ou WhatsApp, abra no Chrome ou no Safari.'
      : e.message === 'rede' ? 'Não consegui conectar. Confira a internet e tente de novo.'
      : 'Este celular não conseguiu carregar o detector de pessoas. Tente pelo Chrome ou Safari atualizado.');
  }
}

function comecarTreino() {
  treino = true; eu = 0;
  canal = abrirTreino(receber, R, B);
  rival = { id: 'robo', nome: 'Robô' };
  adotar(R.novaPartida());
  canal.enviar({ t: 'estado', s: estado });
}

function sair() {
  sessao++;
  canal?.enviar({ t: 'tchau' });
  const c = canal; setTimeout(() => c?.fechar(), 300);
  canal = rival = estado = minha = dele = undefined;
  pedacos = []; tremor = clarao = 0;
  treino = queroRevanche = eleQuer = false; carga = castigo = 0;
  const h = ler('queimadaHistorico'); if (h) $('historico').textContent = `Seu histórico: ${h.v} ${h.v === 1 ? 'vitória' : 'vitórias'} e ${h.d} ${h.d === 1 ? 'derrota' : 'derrotas'}.`;
  mostrar('inicio');
}

// ---------- mensagens ----------
function receber(m) {
  if (m.t === 'oi' && eu === 0) {
    const sumiu = rival && agora() - ultimoSinal > 6000;
    if (rival && rival.id !== m.de && !sumiu) return canal.enviar({ t: 'cheio', para: m.de });
    rival = { id: m.de, nome: String(m.nome).slice(0, 12) };
    ultimoSinal = agora();
    canal.enviar({ t: 'bemvindo', para: m.de, nome: meuNome() });
    if (!estado) adotar(R.novaPartida()); else pintar();
    return canal.enviar({ t: 'estado', s: estado });
  }
  if (m.t === 'bemvindo' && m.para === meuId) {
    rival = { id: m.de, nome: String(m.nome).slice(0, 12) };
    ultimoSinal = agora();
    return;
  }
  if (m.t === 'cheio' && !rival && m.para === meuId) { sair(); return erro('Essa sala já tem dois jogadores.'); }
  if (!rival || m.de !== rival.id) return;
  ultimoSinal = agora();

  if (m.t === 'estado' && m.s && R.deveAdotar(estado, m.s, eu === 1)) adotar(m.s);
  if (m.t === 'bola' && estado?.fase === 'jogo' && m.seq === estado.seq && estado.bola !== eu) {
    const bola = Object.hasOwn(B.BOLAS, m.tipo) ? B.BOLAS[m.tipo] : B.BOLAS.minha;
    const voo = Math.min(2000, Math.max(R.VOO_MINIMO, Number(m.voo) || R.VOO_LENTO)), ini = agora();
    dele = { bola, voo, ini, finta: !!m.finta, seq: m.seq, toques: [], arte: B.imagem(bola.id, B.limparVisual(m.visual)),
      chegadas: bola.gemea ? [ini + voo, ini + voo + bola.gemea] : [ini + voo] };
    recadoAte = 0; sons.arremesso(); vibrar(40);
  }
  if (m.t === 'impacto' && dele && m.seq === dele.seq) { dele.impacto = true; dele.noAlvo = m.noAlvo; }
  if (m.t === 'revanche') { eleQuer = true; talvezRevanche(); }
  if (m.t === 'tchau') { const n = rival.nome; sair(); erro(n + ' saiu da partida.'); }
}
function mudar(tipo, perfeita) {
  adotar(R.aplicar(estado, tipo, perfeita));
  canal.enviar({ t: 'estado', s: estado });
}

function adotar(s) {
  if (estado && JSON.stringify(estado) === JSON.stringify(s)) return;
  const comeco = !estado || s.partida !== estado.partida;
  estado = s; minha = dele = undefined; carga = 0; fintou = false;
  const u = s.ultimo, souAtaque = u.ataque === eu;
  liberaEm = agora() + R.esperaDe(u);
  prazo = liberaEm + R.TEMPO_COM_A_BOLA;
  if (comeco) {
    queroRevanche = eleQuer = false; castigo = 0; recarga = {}; escolhida = 'minha';
    conta = { queimou: 0, agarrou: 0, perfeitas: 0, desviou: 0 };
    pintarMao();
    mostrar('jogo');
    recado('Afastem-se', '4 passos, corpo inteiro na tela', 3500);
    sons.apito();
  } else {
    const [a, b] = {
      queimou: souAtaque ? ['Queimou!', rival.nome + ' perdeu uma vida'] : ['Queimado!', 'Você perdeu uma vida'],
      agarrou: souAtaque ? [u.perfeita ? 'Perfeita!' : 'Agarrou!', rival.nome + (u.perfeita ? ' volta com bola turbinada' : ' pegou a sua bola')]
        : [u.perfeita ? 'Perfeita!' : 'Agarrou!', u.perfeita ? 'Sua próxima bola sai turbinada' : rival.nome + ' perdeu uma vida'],
      desviou: souAtaque ? ['Desviou!', 'A bola passou direto'] : ['Desviou!', 'A bola é sua'],
      tempo: souAtaque ? ['Demorou!', 'A bola passou para o outro lado'] : ['A bola é sua'],
    }[u.tipo];
    const venci = u.round === eu;
    recado(a, u.round != null && s.fase === 'jogo' ? `${venci ? 'Você venceu' : rival.nome + ' venceu'} o round` : b, u.round != null ? 2600 : 850);
    if (u.tipo === 'queimou' ? souAtaque : !souAtaque && u.tipo in conta) conta[u.tipo]++;
    if (u.perfeita && !souAtaque) conta.perfeitas++;
    const meio = [innerWidth / 2, innerHeight / 2];
    if (u.tipo === 'queimou') {
      sons.pancada(); vibrar(souAtaque ? 60 : [120, 50, 120]);
      if (souAtaque) estourar(...meio, 26, ['#FFC233', '#E4472B', '#fff']); else { tremor = 1; clarao = 1; }
    } else if (u.tipo === 'agarrou') {
      sons[u.perfeita ? 'perfeita' : 'agarrou'](); vibrar(60);
      if (!souAtaque) estourar(...meio, u.perfeita ? 40 : 20, ['#FFC233', '#F4EBD3']);
    } else sons.nada();
  }
  if (s.fase === 'fim') {
    const n = s.partida;
    $('fimTitulo').textContent = s.vencedor === eu ? 'Você venceu!' : rival.nome + ' venceu';
    if (!treino) { const h = ler('queimadaHistorico', { v: 0, d: 0 }); h[s.vencedor === eu ? 'v' : 'd']++; gravar('queimadaHistorico', h); }
    $('numeros').innerHTML = [['Queimou', conta.queimou], ['Agarrou', conta.agarrou], ['Perfeitas', conta.perfeitas], ['Desviou', conta.desviou]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
    $('fimTexto').textContent = `${s.rounds[eu]} a ${s.rounds[1 - eu]} em rounds. Vocês já jogaram ${n} ${n === 1 ? 'partida' : 'partidas'} nesta sala.`;
    $('revanche').disabled = false; $('revanche').textContent = 'Revanche';
    setTimeout(() => estado === s && mostrar('fim'), 1300);
    sons.apito();
  }
  pintar();
}

function talvezRevanche() {
  if (estado?.fase !== 'fim') return;
  if (eleQuer && !queroRevanche) $('revanche').textContent = rival.nome + ' quer revanche. Aceitar';
  if (eu === 0 && eleQuer && queroRevanche) {
    adotar(R.novaPartida(estado.partida + 1, estado.seq + 1));
    canal.enviar({ t: 'estado', s: estado });
  }
}

function pintar() {
  $('eu').textContent = meuNome(); $('ele').textContent = rival.nome;
  vidas($('vidasEu'), estado.vidas[eu]); vidas($('vidasEle'), estado.vidas[1 - eu]);
  $('rounds').textContent = `${estado.rounds[eu]}×${estado.rounds[1 - eu]}`;
  $('ritmo').textContent = 'Ritmo ' + (1 / R.ritmoDe(estado.ritmo)).toFixed(1).replace('.', ',') + '×';
}

// ---------- mira ----------
const emPixels = c => ({ x: c.x * video.videoWidth, y: c.y * video.videoHeight, w: c.w * video.videoWidth, h: c.h * video.videoHeight });
function alvoNaMira() {
  if (agora() - visao.t > 700) return null;
  const vw = video.videoWidth, vh = video.videoHeight;
  // A detecção é de alguns instantes atrás: leva o centro da mira de agora para aquela imagem.
  const p = R.projetar(visao.giro, R.raio(V.giroEm(), vw / 2, vh / 2, vw, vh), vw, vh);
  return visao.caixas.map(emPixels).find(c => R.dentro(p, c)) || null;
}

const minhaVez = () => estado?.fase === 'jogo' && estado.bola === eu && !minha && agora() >= liberaEm;

function pintarMao() {
  $('mao').replaceChildren(...['minha', ...mao].map(id => {
    const b = document.createElement('button'), falta = recarga[id] || 0;
    b.dataset.id = id; b.setAttribute('aria-pressed', id === escolhida); b.disabled = !!falta;
    b.setAttribute('aria-label', B.BOLAS[id].nome + (falta ? `, volta em ${falta}` : ''));
    b.append(mini(id, 96));
    if (falta) { const n = document.createElement('span'); n.textContent = falta; b.append(n); }
    return b;
  }));
  $('nomeBola').textContent = B.BOLAS[escolhida].nome;
}
function mini(id, lado) {
  const c = document.createElement('canvas'); c.width = c.height = lado;
  c.getContext('2d').drawImage(B.imagem(id, visual), 0, 0, lado, lado);
  return c;
}

function jogar(finta, carregada = false) {
  if (!minhaVez() || (finta && fintou)) return;
  if (!alvoNaMira()) { recado('Fora da mira', '', 500); sons.nada(); return; }
  const bola = B.BOLAS[escolhida], seq = estado.seq;
  const voo = R.tempoVoo(bola, { carregada: finta ? Math.random() < .5 : carregada, ritmo: estado.ritmo, turbo: estado.turbo === eu });
  const vw = video.videoWidth, vh = video.videoHeight;
  const b = minha = { ini: agora(), bola, voo, finta, seq, arte: B.imagem(bola.id, visual), dir: R.raio(V.giroEm(), vw / 2, vh / 2, vw, vh) };
  canal.enviar({ t: 'bola', tipo: bola.id, visual, voo, finta, seq });
  sons.arremesso(); vibrar(30);
  if (finta) { fintou = true; prazo += voo; setTimeout(() => { if (minha === b) minha = undefined; }, voo + 100); return; }
  for (const id in recarga) if (recarga[id]) recarga[id]--;
  if (bola.id !== 'minha') { recarga[bola.id] = B.RECARGA; escolhida = 'minha'; }
  pintarMao();
  julgar(b);
}

// A bola segue reta para onde foi jogada. Vale onde o adversário está quando ela chega.
async function julgar(b) {
  const chegada = b.ini + b.voo;
  await pausa(b.voo);
  let noAlvo = false, vista = 0;
  // Celular lento precisa de mais tempo para ver a imagem da chegada.
  const limite = chegada + Math.min(1800, Math.max(400, visao.ms * 3));
  while (agora() < limite && minha === b) {
    if (visao.t >= chegada && visao.t !== vista) {
      vista = visao.t;
      if (visao.caixas.length) {
        const p = R.projetar(visao.giro, b.dir, video.videoWidth, video.videoHeight);
        noAlvo = visao.caixas.map(emPixels).some(c => R.dentro(p, c, b.bola.folga));
        break;
      }
    }
    await pausa(10);
  }
  if (minha !== b) return;       // já foi agarrada
  canal.enviar({ t: 'impacto', noAlvo, seq: b.seq });
  await pausa(4000);
  if (minha === b) mudar('tempo'); // a resposta se perdeu no caminho
}

function tocar() {
  if (!dele || dele.perdeu) return;
  const t = agora();
  if (t < castigo) { sons.nada(); return; }
  dele.toques.push(t);
  if (dele.finta) return;
  const a = R.agarrar(dele.toques, dele.chegadas, dele.bola.janela, t);
  if (a.pegou) return mudar('agarrou', a.perfeita);
  if (!a.fim) { recado('Mais uma!', '', 300); return som(500, 900, .1); }
  dele.perdeu = true;
  const i = dele.toques.length - 1;
  recado(t < dele.chegadas[i] ? 'Cedo!' : 'Tarde!', '', 500); sons.nada();
}

// ---------- laço do jogo ----------
const tela = $('desenho'), g = tela.getContext('2d');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
let pedacos = [], tremor = 0, clarao = 0, nitidez = 2, lentos = 0, antes = 0;

function estourar(x, y, n, cores) {
  if (calmo) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 7, v = 180 + Math.random() * 520;
    pedacos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 160, r: 3 + Math.random() * 7, vida: 1, cor: cores[i % cores.length] });
  }
}
function bola(arte, x, y, r, opaca = 1, giro = 0) {
  if (opaca <= 0 || r < 1) return;
  g.globalAlpha = Math.min(1, opaca);
  g.translate(x, y); g.rotate(giro);
  g.drawImage(arte, -r, -r, r * 2, r * 2);
  g.rotate(-giro); g.translate(-x, -y);
  g.globalAlpha = 1;
}
function aro(x, y, r, cor, grossura, opaca = 1) {
  g.globalAlpha = Math.max(0, Math.min(1, opaca)); g.strokeStyle = cor; g.lineWidth = grossura;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
}

function quadro() {
  requestAnimationFrame(quadro);
  const t = agora(), dt = Math.min(50, t - antes); antes = t;
  // Se o celular não acompanha, desenha com menos nitidez para continuar liso.
  if (nitidez > 1 && !$('jogo').hidden) { lentos = Math.max(0, lentos + (dt > 24 ? 1 : -0.5)); if (lentos > 40) { nitidez = nitidez > 1.5 ? 1.5 : 1; lentos = 0; } }
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, nitidez);
  if (tela.width !== Math.round(W * d) || tela.height !== Math.round(H * d)) { tela.width = Math.round(W * d); tela.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  if (!estado || $('jogo').hidden) return;
  if (tremor > 0) { tremor -= dt / 350; if (!calmo) g.translate((Math.random() - .5) * 26 * tremor, (Math.random() - .5) * 26 * tremor); }

  const vw = video.videoWidth || 1, vh = video.videoHeight || 1, k = Math.max(W / vw, H / vh), giro = V.giroEm();
  const naTela = p => p && { x: (p.x - vw / 2) * k + W / 2, y: (p.y - vh / 2) * k + H / 2 };
  const ataque = estado.fase === 'jogo' && estado.bola === eu;
  const alvo = ataque && alvoNaMira();

  // mira: a bola escolhida já aparece no centro
  if (ataque && !minha) {
    const cheia = carga ? Math.min(1, (t - carga) / R.CARGA) : 0;
    aro(W / 2, H / 2, alvo ? 36 : 44, alvo ? '#FFC233' : '#fff', alvo ? 6 : 3);
    bola(B.imagem(escolhida, visual), W / 2, H * .5 + 78, 24 + cheia * 8);
    g.fillStyle = alvo ? '#FFC233' : '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 4, 0, 7); g.fill();
    if (cheia) { g.strokeStyle = '#E4472B'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, 48, -Math.PI / 2, -Math.PI / 2 + cheia * Math.PI * 2); g.stroke(); }
    const c = alvo && naTela(R.projetar(giro, R.raio(visao.giro, alvo.x + alvo.w / 2, alvo.y + alvo.h / 2, vw, vh), vw, vh));
    if (c) {
      // desliza até a nova posição em vez de pular a cada detecção
      const n = { x: c.x, y: c.y, w: alvo.w * k, h: alvo.h * k }, m = 1 - Math.exp(-dt / 45);
      caixa = caixa ? { x: caixa.x + (n.x - caixa.x) * m, y: caixa.y + (n.y - caixa.y) * m, w: caixa.w + (n.w - caixa.w) * m, h: caixa.h + (n.h - caixa.h) * m } : n;
      const q = Math.min(caixa.w, caixa.h) * .2;
      g.strokeStyle = '#FFC233'; g.lineWidth = 5; g.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = caixa.x + sx * caixa.w / 2, y = caixa.y + sy * caixa.h / 2;
        g.moveTo(x - sx * q, y); g.lineTo(x, y); g.lineTo(x, y - sy * q);
      }
      g.stroke();
    } else caixa = null;
  }

  // minha bola indo, com rastro
  if (minha) {
    const p = naTela(R.projetar(giro, minha.dir, vw, vh));
    const voar = (ini, opaca) => {
      const f = (t - ini) / minha.voo, e = Math.min(1, f);
      if (!p || f < 0 || f > 1.12) return;
      const some = minha.finta ? 1 - (f - R.FIM_DA_FINTA) * 10 : 1 - (f - 1) * 8;
      bola(minha.arte, p.x + (minha.bola.id === 'raio' ? Math.sin(e * 15) * 50 * (1 - e) : 0),
        p.y + (1 - e) * (1 - e) * H * .35 - Math.sin(e * Math.PI) * 40, W * (.2 - .165 * e), Math.min(1, some) * opaca, e * 9);
    };
    for (const s of minha.bola.gemea ? [minha.ini + minha.bola.gemea * .5, minha.ini] : [minha.ini])
      for (let i = calmo ? 0 : 4; i >= 0; i--) voar(s + i * 22, i ? .28 - i * .05 : 1);
  }

  // bola vindo
  if (dele) {
    const { bola: tipo, voo, ini } = dele, alvoR = Math.min(W, H) * .32, x = W / 2, y = H * .47;
    const f = (t - ini) / voo, some = dele.finta ? 1 - (f - R.FIM_DA_FINTA) * 14 : 1;
    dele.chegadas.map((c, i) => [c, i]).reverse().forEach(([c, i]) => {
      const fi = (t - (c - voo)) / voo;
      if (fi < 0 || fi > 1.25 || i < dele.toques.length) return;
      for (let j = calmo ? 0 : 3; j >= 0; j--) {
        const p = B.trajeto(tipo.id, Math.max(0, fi - j * .035));
        bola(dele.arte, x + p.dx * W * .32, y, alvoR * (.07 + .93 * p.escala), p.alfa * some * (fi > 1 ? 1 - (fi - 1) * 4 : 1) * (j ? .2 : 1), (fi - j * .035) * 6);
      }
    });
    const perto = Math.max(0, 1 - Math.abs(t - (dele.chegadas[dele.toques.length] ?? 0)) / tipo.janela);
    aro(x, y, alvoR, t < castigo || dele.perdeu ? '#9aa' : tipo.cor, 7 + perto * 8, some);
    if (tipo.gemea && !dele.perdeu) for (let i = 0; i < 2; i++) { g.fillStyle = i < dele.toques.length ? tipo.cor : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x - 16 + i * 32, y + alvoR + 28, 9, 0, 7); g.fill(); }

    if (dele.finta && f >= R.FIM_DA_FINTA) {
      if (dele.toques.length) { castigo = t + R.CASTIGO_FINTA; recado('Era finta!', 'Você não agarra por 3 segundos', 1100); sons.pancada(); vibrar(120); }
      else recado('Era finta!', '', 500);
      dele = undefined;
    } else if (dele.impacto && (dele.perdeu || R.agarrar(dele.toques, dele.chegadas, tipo.janela, t).fim)) {
      mudar(dele.noAlvo ? 'queimou' : 'desviou');
    } else if (t > ini + voo + 6000) dele = undefined;
  }

  // estilhaços e clarão
  if (pedacos.length) {
    const s = dt / 1000;
    for (const p of pedacos) { p.vida -= s * 1.6; p.vy += 1500 * s; p.x += p.vx * s; p.y += p.vy * s; g.globalAlpha = Math.max(0, p.vida); g.fillStyle = p.cor; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
    g.globalAlpha = 1; pedacos = pedacos.filter(p => p.vida > 0);
  }
  if (clarao > 0) { clarao -= dt / 450; g.globalAlpha = Math.max(0, clarao * .5); g.fillStyle = '#E4472B'; g.fillRect(-30, -30, W + 60, H + 60); g.globalAlpha = 1; }

  if (ataque && !minha && t > prazo) return mudar('tempo');

  // textos e botões
  const falta = Math.ceil((prazo - t) / 1000);
  if (t > recadoAte) {
    if (estado.fase === 'fim') recado('', '', 0);
    else if (!treino && t - ultimoSinal > 5000) recado('Sem sinal', 'Esperando ' + rival.nome + ' voltar', 300);
    else if (visao.erro) recado('Câmera travou', 'Feche e abra o jogo de novo', 300);
    else if (ataque && !minha) recado(t < liberaEm ? 'A bola é sua' : alvo ? 'Na mira' : 'Mire no corpo', t < liberaEm ? '' : estado.turbo === eu ? 'Turbinada!' : falta <= 3 ? falta + ' segundos' : '', 0);
    else if (!ataque && !dele) recado(t < castigo ? 'Só desvie!' : 'Defenda', '', 0);
    else recado('', '', 0);
  }
  const pode = minhaVez() && !!alvo, cheia = !!carga && t - carga >= R.CARGA;
  if (mudou('ataque', ataque)) { $('botoes').style.visibility = ataque ? 'visible' : 'hidden'; }
  if (mudou('pode', pode)) $('arremessar').style.opacity = pode ? 1 : .55;
  if (mudou('finta', !pode || fintou)) $('fintar').disabled = !pode || fintou;
  if (mudou('carga', carga ? Math.min(1, (t - carga) / R.CARGA) : 0)) $('arremessar').style.setProperty('--carga', ultimos.carga);
  if (mudou('forte', cheia)) $('arremessar').classList.toggle('forte', cheia);
  if (mudou('tecnico', `detecção ${visao.ms} ms (${visao.tipo}) · ${V.temGiro() ? 'giro ok' : 'sem giro'}`)) $('estado').textContent = ultimos.tecnico;
}
let caixa;
requestAnimationFrame(quadro);

// Repete o estado a cada segundo: conserta mensagem perdida e avisa que estou aqui.
setInterval(() => {
  if (!canal || !rival || !estado) return;
  canal.enviar({ t: 'estado', s: estado });
  if (queroRevanche && estado.fase === 'fim') canal.enviar({ t: 'revanche' });
}, 1000);

// ---------- botões ----------
$('criar').onclick = () => preparar('criar');
$('treinar').onclick = () => preparar('treino');
$('entrar').onclick = () => /^[a-z]{4}$/i.test($('codigo').value.trim()) ? preparar('entrar') : erro('O código da sala tem 4 letras.');
$('cancelar').onclick = $('sair').onclick = $('sairFim').onclick = sair;
$('convidar').onclick = async () => {
  const url = `${location.origin}${location.pathname}?sala=${codigo}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Queimada', text: 'Te desafio na queimada. Entra aqui:', url });
    else { await navigator.clipboard.writeText(url); $('convidar').textContent = 'Link copiado'; }
  } catch {}
};
$('revanche').onclick = () => {
  queroRevanche = true;
  $('revanche').disabled = true; $('revanche').textContent = 'Esperando ' + rival.nome;
  canal.enviar({ t: 'revanche' });
  talvezRevanche();
};
const botao = $('arremessar');
// Dá para segurar antes de a vez abrir: ela sai assim que soltar.
botao.onpointerdown = e => { if (estado?.fase === 'jogo' && estado.bola === eu && !minha) { botao.setPointerCapture(e.pointerId); carga = agora(); } };
botao.onpointerup = () => { if (carga) { const forte = agora() - carga >= R.CARGA; carga = 0; jogar(false, forte); } };
botao.onpointercancel = () => { carga = 0; };
$('fintar').onclick = () => jogar(true);
$('mao').onpointerdown = e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) { escolhida = b.dataset.id; pintarMao(); }
};

// ---------- minhas bolas ----------
function pintarVestiario() {
  $('provador').replaceChildren(mini('minha', 256));
  for (const campo of ['cor', 'cor2']) $(campo).replaceChildren(...B.CORES.map((c, i) => {
    const b = document.createElement('button');
    b.style.background = c; b.dataset.v = c; b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.setAttribute('aria-pressed', visual[campo] === c);
    return b;
  }));
  $('estampa').replaceChildren(...Object.entries(B.ESTAMPAS).map(([id, nome]) => {
    const b = document.createElement('button'); b.textContent = nome; b.dataset.v = id; b.setAttribute('aria-pressed', visual.estampa === id); return b;
  }));
  $('especiais').replaceChildren(...B.ESPECIAIS.map(id => {
    const b = document.createElement('button'), t = document.createElement('span'), n = document.createElement('b');
    n.textContent = B.BOLAS[id].nome; t.append(n, B.BOLAS[id].texto);
    b.dataset.v = id; b.setAttribute('aria-pressed', mao.includes(id)); b.append(mini(id, 112), t); return b;
  }));
  $('quantas').textContent = mao.length === B.NA_MAO ? 'Sua mão está pronta. Escolher outra troca a mais antiga.' : `Faltam ${B.NA_MAO - mao.length}.`;
  $('capa').replaceChildren(...[mao[0], 'minha', mao[1]].filter(Boolean).map(id => mini(id, 256)));
}
function trocar(campo) {
  $(campo).onclick = e => { const b = e.target.closest('button'); if (!b) return; visual[campo] = b.dataset.v; gravar('queimadaVisual', visual); pintarVestiario(); };
}
['cor', 'cor2', 'estampa'].forEach(trocar);
$('letras').value = visual.letras;
$('letras').oninput = () => { visual = B.limparVisual({ ...visual, letras: $('letras').value }); $('letras').value = visual.letras; gravar('queimadaVisual', visual); pintarVestiario(); };
$('especiais').onclick = e => {
  const id = e.target.closest('button')?.dataset.v;
  if (!id || mao.includes(id)) return;
  mao = [...mao, id].slice(-B.NA_MAO); gravar('queimadaMao', mao); pintarVestiario();
};
$('abrirBolas').onclick = () => { mostrar('vestiario'); $('vestiario').scrollTop = 0; };
$('fecharBolas').onclick = () => mostrar('inicio');
document.fonts.load('100px Bungee').finally(pintarVestiario);
$('jogo').addEventListener('pointerdown', e => { if (!e.target.closest('#sair, #mao')) tocar(); });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (!document.hidden) { navigator.wakeLock?.request('screen').catch(() => {}); video.play().catch(() => {}); } });

try { $('nome').value = localStorage.queimadaNome || ''; } catch {}
const convite = new URLSearchParams(location.search).get('sala');
if (/^[a-z]{4}$/i.test(convite || '')) {
  $('codigo').value = convite.toUpperCase();
  $('chamada').textContent = 'Você foi desafiado. Toque em Entrar.';
  $('criar').className = 'vazado'; $('entrar').className = 'cheio';
  $('criar').before($('porCodigo'));
}
