import * as R from './regras.js';
import * as V from './visao.js';
import { abrirCanal, abrirTreino, meuId } from './rede.js';

const $ = id => document.getElementById(id);
const agora = () => performance.now();
const { visao, video } = V;

let canal, codigo, eu = 0, rival, estado, treino = false;
let liberaEm = 0, prazo = 0;       // quando posso arremessar e até quando
let minha, dele;                   // bola que joguei / bola que vem na minha direção
let castigo = 0, fintou = false, carga = 0;
let ultimoSinal = 0, queroRevanche = false, eleQuer = false;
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
  nada: () => som(300, 200, .12, 'triangle', .12), apito: () => som(1900, 2100, .3, 'square', .08),
};
const vibrar = p => navigator.vibrate?.(p);

// ---------- telas ----------
function mostrar(qual) {
  for (const id of ['inicio', 'espera', 'jogo', 'fim']) $(id).hidden = id !== qual && !(qual === 'fim' && id === 'jogo');
}
function erro(texto) { $('erro').textContent = texto; $('erro').hidden = !texto; }
let recadoAte = 0;
function recado(grande, pequeno = '', dura = 1500) {
  $('recado').textContent = grande;
  if (pequeno) { const s = document.createElement('small'); s.textContent = pequeno; $('recado').append(s); }
  recadoAte = agora() + dura;
}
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
  canal = abrirTreino(receber, R);
  rival = { id: 'robo', nome: 'Robô' };
  adotar(R.novaPartida());
  canal.enviar({ t: 'estado', s: estado });
}

function sair() {
  sessao++;
  canal?.enviar({ t: 'tchau' });
  const c = canal; setTimeout(() => c?.fechar(), 300);
  canal = rival = estado = minha = dele = undefined;
  treino = queroRevanche = eleQuer = false; carga = castigo = 0;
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
    dele = { ini: agora(), voo: m.voo, finta: m.finta, seq: m.seq, toque: null };
    recadoAte = 0; sons.arremesso(); vibrar(40);
  }
  if (m.t === 'impacto' && dele && m.seq === dele.seq) { dele.impacto = true; dele.noAlvo = m.noAlvo; }
  if (m.t === 'revanche') { eleQuer = true; talvezRevanche(); }
  if (m.t === 'tchau') { const n = rival.nome; sair(); erro(n + ' saiu da partida.'); }
}
function mudar(tipo) {
  adotar(R.aplicar(estado, tipo));
  canal.enviar({ t: 'estado', s: estado });
}

function adotar(s) {
  if (estado && JSON.stringify(estado) === JSON.stringify(s)) return;
  const comeco = !estado || s.partida !== estado.partida;
  estado = s; minha = dele = undefined; carga = 0; fintou = false;
  const u = s.ultimo, souAtaque = u.ataque === eu;
  const espera = comeco ? 6000 : u.round != null ? 4500 : 1700;
  liberaEm = agora() + espera;
  prazo = liberaEm + R.TEMPO_COM_A_BOLA;
  if (comeco) {
    queroRevanche = eleQuer = false; castigo = 0;
    mostrar('jogo');
    recado('Afastem-se', '4 passos, corpo inteiro na tela', 4500);
    sons.apito();
  } else {
    const [a, b] = {
      queimou: souAtaque ? ['Queimou!', rival.nome + ' perdeu uma vida'] : ['Queimado!', 'Você perdeu uma vida'],
      agarrou: souAtaque ? ['Agarrou!', rival.nome + ' pegou a sua bola'] : ['Agarrou!', rival.nome + ' perdeu uma vida'],
      desviou: souAtaque ? ['Desviou!', 'A bola passou direto'] : ['Desviou!', 'A bola é sua'],
      tempo: souAtaque ? ['Demorou!', 'A bola passou para o outro lado'] : ['A bola é sua'],
    }[u.tipo];
    const venci = u.round === eu;
    recado(a, u.round != null && s.fase === 'jogo' ? `${venci ? 'Você venceu' : rival.nome + ' venceu'} o round` : b, u.round != null ? 3500 : 1500);
    if (u.tipo === 'queimou') { sons.pancada(); vibrar(souAtaque ? 60 : [150, 60, 150]); }
    else if (u.tipo === 'agarrou') { sons.agarrou(); vibrar(60); } else sons.nada();
  }
  if (s.fase === 'fim') {
    const n = s.partida;
    $('fimTitulo').textContent = s.vencedor === eu ? 'Você venceu!' : rival.nome + ' venceu';
    $('fimTexto').textContent = `${s.rounds[eu]} a ${s.rounds[1 - eu]} em rounds. Vocês já jogaram ${n} ${n === 1 ? 'partida' : 'partidas'} nesta sala.`;
    $('revanche').disabled = false; $('revanche').textContent = 'Revanche';
    setTimeout(() => estado === s && mostrar('fim'), 1600);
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

function jogar(finta) {
  if (!minhaVez() || !alvoNaMira() || (finta && fintou)) return;
  const rapida = finta ? Math.random() < .5 : carga && agora() - carga >= R.CARGA;
  const voo = rapida ? R.VOO_RAPIDO : R.VOO_LENTO, seq = estado.seq;
  const vw = video.videoWidth, vh = video.videoHeight;
  const b = minha = { ini: agora(), voo, finta, seq, dir: R.raio(V.giroEm(), vw / 2, vh / 2, vw, vh) };
  canal.enviar({ t: 'bola', voo, finta, seq });
  sons.arremesso(); vibrar(30);
  if (finta) { fintou = true; prazo += voo; setTimeout(() => { if (minha === b) minha = undefined; }, voo + 250); }
  else julgar(b);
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
        noAlvo = visao.caixas.map(emPixels).some(c => R.dentro(p, c));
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
  if (!dele || dele.toque != null) return;
  const t = agora();
  if (t < castigo) { sons.nada(); return; }
  dele.toque = t;
  if (dele.finta) return;
  if (Math.abs(t - dele.ini - dele.voo) <= R.JANELA_PEGA) mudar('agarrou');
  else { recado(t < dele.ini + dele.voo ? 'Cedo!' : 'Tarde!', '', 700); sons.nada(); }
}

// ---------- laço do jogo ----------
const tela = $('desenho'), g = tela.getContext('2d');
function bola(x, y, r, opaca = 1) {
  g.globalAlpha = Math.max(0, opaca);
  const c = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  c.addColorStop(0, '#ff8b68'); c.addColorStop(.55, '#E4472B'); c.addColorStop(1, '#9c2612');
  g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.strokeStyle = 'rgba(80,15,5,.5)'; g.lineWidth = Math.max(1, r * .05);
  g.beginPath(); g.arc(x - r * .9, y, r * .95, -.75, .75); g.stroke();
  g.beginPath(); g.arc(x + r * .9, y, r * .95, 2.4, 3.9); g.stroke();
  g.globalAlpha = 1;
}

function quadro() {
  requestAnimationFrame(quadro);
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  if (tela.width !== Math.round(W * d) || tela.height !== Math.round(H * d)) { tela.width = Math.round(W * d); tela.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  if (!estado || $('jogo').hidden) return;
  const t = agora(), vw = video.videoWidth || 1, vh = video.videoHeight || 1, k = Math.max(W / vw, H / vh);
  const naTela = p => p && { x: (p.x - vw / 2) * k + W / 2, y: (p.y - vh / 2) * k + H / 2 };
  const ataque = estado.fase === 'jogo' && estado.bola === eu;
  const alvo = ataque && alvoNaMira();

  // mira
  if (ataque && !minha) {
    g.strokeStyle = alvo ? '#FFC233' : 'rgba(255,255,255,.85)'; g.lineWidth = alvo ? 6 : 3;
    g.beginPath(); g.arc(W / 2, H / 2, alvo ? 34 : 42, 0, 7); g.stroke();
    g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(W / 2, H / 2, 4, 0, 7); g.fill();
    if (alvo) {
      const c = naTela(R.projetar(V.giroEm(), R.raio(visao.giro, alvo.x + alvo.w / 2, alvo.y + alvo.h / 2, vw, vh), vw, vh));
      if (c) {
        const w = alvo.w * k, h = alvo.h * k, q = Math.min(w, h) * .2;
        g.beginPath();
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const x = c.x + sx * w / 2, y = c.y + sy * h / 2;
          g.moveTo(x - sx * q, y); g.lineTo(x, y); g.lineTo(x, y - sy * q);
        }
        g.stroke();
      }
    }
  }
  // minha bola indo
  if (minha) {
    const f = (t - minha.ini) / minha.voo, p = naTela(R.projetar(V.giroEm(), minha.dir, vw, vh));
    if (p && f < 1.15) {
      const e = Math.min(1, f), some = minha.finta ? 1 - (f - R.FIM_DA_FINTA) * 8 : 1 - (f - 1) * 7;
      bola(p.x, p.y + (1 - e) * (1 - e) * H * .35 - Math.sin(e * Math.PI) * 40, W * (.2 - .165 * e), Math.min(1, some));
    }
  }
  // bola vindo
  if (dele) {
    const f = (t - dele.ini) / dele.voo, alvoR = Math.min(W, H) * .32;
    const some = dele.finta ? 1 - (f - R.FIM_DA_FINTA) * 12 : 1;
    if (some > 0) {
      const x = W / 2, y = H * .5;
      bola(x, y, alvoR * (.08 + .92 * f * f), some);
      g.globalAlpha = Math.min(1, some); g.strokeStyle = t < castigo ? '#999' : '#FFC233'; g.lineWidth = 8;
      g.beginPath(); g.arc(x, y, alvoR, 0, 7); g.stroke(); g.globalAlpha = 1;
    }
    if (dele.finta && f >= R.FIM_DA_FINTA) {
      if (dele.toque != null) { castigo = t + R.CASTIGO_FINTA; recado('Era finta!', 'Você não pode agarrar por 2,5 segundos', 1500); sons.pancada(); vibrar(120); }
      else recado('Era finta!', '', 700);
      dele = undefined;
    } else if (dele.impacto && t > dele.ini + dele.voo + R.JANELA_PEGA) {
      mudar(R.resolver({ toque: dele.toque, chegada: dele.ini + dele.voo, noAlvo: dele.noAlvo }));
    } else if (t > dele.ini + dele.voo + 5000) dele = undefined;
  }

  // tempo com a bola
  if (ataque && !minha && t > prazo) return mudar('tempo');

  // textos
  const falta = Math.ceil((prazo - t) / 1000);
  if (t > recadoAte) {
    if (estado.fase === 'fim') $('recado').textContent = '';
    else if (rival && !treino && t - ultimoSinal > 5000) recado('Sem sinal', 'Esperando ' + rival.nome + ' voltar', 300);
    else if (visao.erro) recado('Câmera travou', 'Feche e abra o jogo de novo', 300);
    else if (ataque && !minha) recado(t < liberaEm ? 'A bola é sua' : alvo ? 'Na mira' : 'Mire no corpo', t < liberaEm ? '' : falta <= 5 ? falta + ' segundos' : '', 90);
    else if (!ataque && !dele) recado(t < castigo ? 'Só desvie!' : 'Defenda', t < castigo ? '' : 'Desvie ou agarre', 90);
    else $('recado').textContent = '';
  }
  $('botoes').style.visibility = ataque ? 'visible' : 'hidden';
  const pode = minhaVez() && !!alvo;
  $('arremessar').style.opacity = pode ? 1 : .55;
  $('fintar').disabled = !pode || fintou;
  const c = carga ? Math.min(1, (t - carga) / R.CARGA) : 0;
  $('arremessar').style.setProperty('--carga', c);
  $('arremessar').classList.toggle('forte', c >= 1);
  $('estado').textContent = `detecção ${visao.ms} ms (${visao.tipo}) · ${V.temGiro() ? 'giro ok' : 'sem giro'}`;
}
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
botao.onpointerdown = e => { if (minhaVez()) { botao.setPointerCapture(e.pointerId); carga = agora(); } };
botao.onpointerup = () => { if (carga) { jogar(false); carga = 0; } };
botao.onpointercancel = () => { carga = 0; };
$('fintar').onclick = () => jogar(true);
$('jogo').addEventListener('pointerdown', e => { if (!e.target.closest('#sair')) tocar(); });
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
