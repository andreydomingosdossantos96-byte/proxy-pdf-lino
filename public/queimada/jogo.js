import * as R from './regras.js';
import * as B from './bolas.js';
import * as V from './visao.js';
import * as T from './torneio.js';
import * as clipe from './clipe.js';
import { ligar as ligarSom, som, sons, falar, batida, silenciar, definirNarrador } from './som.js';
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
let mochila = R.limparMochila(ler('queimadaMochila')), usadas = new Set(), ativas = {}, freado = false, fumacaAte = 0;
let curva = 0, dedoX = 0;           // -1 esquerda, 1 direita
const visto = ler('queimadaDicas', { ataque: 0, defesa: 0 });
let moral = 0, armada = false, sequencia = 0;  // barra de Moral, Suprema pronta, jogadas boas seguidas
let longe = false, boneco = null;   // cada um na sua casa; e quem é desenhado na câmera (torneio, paredão ou amigo longe)
let solo = 0, folego = R.FOLEGO;    // solo: índice do torneio ou 'paredao'
let quadros = 0, tempoJogado = 0;   // para o relatório
let adv = 0, bemEm = 0, ultimaZoada = 0;       // adversário do torneio
let sessao = 0;                    // invalida esperas de uma sala que já foi fechada

const vibrar = p => navigator.vibrate?.(p);

// ---------- telas ----------
function mostrar(qual) {
  for (const id of ['inicio', 'torneio', 'vestiario', 'espera', 'jogo', 'fim']) $(id).hidden = id !== qual && !(qual === 'fim' && id === 'jogo');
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
  el.innerHTML = Array.from({ length: R.vidasDo(estado.modo) }, (_, i) => `<i class="${i < n ? '' : 'foi'}"></i>`).join('');
  el.setAttribute('aria-label', n + ' vidas');
}

// ---------- entrada ----------
const meuNome = () => $('nome').value.trim().slice(0, 12) || 'Jogador';
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const sortear = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), n => LETRAS[n % LETRAS.length]).join('');
const pausa = ms => new Promise(r => setTimeout(r, ms));

async function preparar(modo) {
  const s = ++sessao;
  erro('');
  try { localStorage.queimadaNome = meuNome(); } catch {}
  codigo = $('codigo').value.trim().toUpperCase();
  longe = modo === 'criarLonge' || (modo === 'entrar' && R.codigoLonge(codigo));
  const solitario = modo === 'treino', cria = modo === 'criar' || modo === 'criarLonge';
  $('espera').dataset.modo = longe ? 'longe' : 'perto';
  definirNarrador(modo !== 'entrar' || longe);
  ligarSom();
  $('salaCodigo').hidden = $('convidar').hidden = true;
  $('esperaTitulo').textContent = 'Preparando a câmera';
  $('esperaTexto').textContent = solitario || longe ? '' : 'Na primeira vez baixa uns 20 MB. Se puder, use o Wi-Fi.';
  mostrar('espera');
  try {
    await V.ligarGiro();       // precisa ser o primeiro pedido depois do toque
    await V.ligarCamera();
    navigator.wakeLock?.request('screen').catch(() => {});
    visao.parada = solitario || longe;
    if (solitario) { if (s === sessao) comecarTreino(); return; } // o adversário é desenhado: não precisa do detector
    if (!longe) { await V.carregarDetector(); if (s === sessao) V.rodarDeteccao(); }
    if (s !== sessao) return;
    eu = cria ? 0 : 1;
    if (cria) codigo = sortear(longe ? 5 : 4);
    const c = await abrirCanal(codigo, receber);
    if (s !== sessao) return c.fechar();
    canal = c;
    $('salaCodigo').textContent = codigo;
    $('salaCodigo').hidden = false;
    if (eu === 0) {
      $('esperaTitulo').textContent = 'Chame o adversário';
      $('esperaTexto').textContent = longe ? 'Pode ser de qualquer lugar. Ele abre o link ou digita este código:' : 'Ele abre o link ou digita este código:';
      $('convidar').hidden = false;
      return;
    }
    $('esperaTitulo').textContent = 'Entrando na sala';
    $('esperaTexto').textContent = '';
    for (let i = 0; !rival && s === sessao; i++) {
      canal.enviar({ t: 'oi', nome: meuNome(), patente: R.patente(pontos()), visual });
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
  canal?.fechar();
  treino = true; eu = 0; estado = undefined;
  boneco = solo === 'paredao' ? T.paredao() : T.ADVERSARIOS[adv];
  T.posicionar();
  canal = abrirTreino(receber, R, B, boneco, T.fugir);
  rival = { id: 'robo', nome: boneco.nome };
  adotar(solo === 'paredao' ? R.novoParedao() : R.novaPartida());
  canal.enviar({ t: 'estado', s: estado });
}
const pontos = () => Number(ler('queimadaPontos', 0)) || 0;
const nomePatente = i => R.PATENTES[i]?.[1] || R.PATENTES[0][1];
function pintarHistorico() {
  const h = ler('queimadaHistorico', { v: 0, d: 0 }), p = pontos(), i = R.patente(p), prox = R.PATENTES[i + 1];
  $('historico').textContent = p ? `${nomePatente(i)} · ${p} pontos · ${h.v}V ${h.d}D` + (prox ? ` · faltam ${prox[0] - p} para ${prox[1]}` : '') : '';
}

function sair() {
  sessao++;
  canal?.enviar({ t: 'tchau' });
  const c = canal; setTimeout(() => c?.fechar(), 300);
  canal = rival = estado = minha = dele = undefined;
  pedacos = []; tremor = clarao = 0;
  treino = longe = queroRevanche = eleQuer = false; boneco = null; carga = castigo = fumacaAte = 0; armada = false;
  batida(false); clipe.parar(); pintarHistorico();
  mostrar('inicio');
}

// ---------- mensagens ----------
function receber(m) {
  if (m.t === 'oi' && eu === 0) {
    const sumiu = rival && agora() - ultimoSinal > 6000;
    if (rival && rival.id !== m.de && !sumiu) return canal.enviar({ t: 'cheio', para: m.de });
    rival = { id: m.de, nome: String(m.nome).slice(0, 12), patente: m.patente | 0, visual: B.limparVisual(m.visual) };
    if (longe) boneco = T.bonecoDe(rival);
    ultimoSinal = agora();
    canal.enviar({ t: 'bemvindo', para: m.de, nome: meuNome(), patente: R.patente(pontos()), visual });
    if (!estado) adotar(R.novaPartida()); else pintar();
    return canal.enviar({ t: 'estado', s: estado });
  }
  if (m.t === 'bemvindo' && m.para === meuId) {
    rival = { id: m.de, nome: String(m.nome).slice(0, 12), patente: m.patente | 0, visual: B.limparVisual(m.visual) };
    if (longe) boneco = T.bonecoDe(rival);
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
    const suprema = !!m.suprema;
    const finta = !!m.finta, lado = -Math.sign(m.curva | 0), dv = B.limparVisual(m.visual);
    const luva = ativas.luva, olho = ativas.olho; ativas.olho = false; if (!finta) ativas.luva = false;
    const outras = Object.keys(B.BOLAS).filter(id => id !== 'camaleao');
    dele = { bola, suprema, lado, olho, visual: dv, janela: bola.janela * (suprema ? .75 : 1) * (luva ? 1.9 : 1),
      falsa: bola.disfarce && B.imagem(outras[Math.floor(Math.random() * outras.length)], dv), tombo: R.inclinacao(V.giroEm()), voo, ini, finta, seq: m.seq, toques: [], arte: B.imagem(bola.id, dv),
      chegadas: bola.gemea ? [ini + voo, ini + voo + bola.gemea] : [ini + voo] };
    recadoAte = 0; sons[suprema ? 'suprema' : 'arremesso'](); vibrar(40); pintarItens();
    if (suprema) falar('suprema');
  }
  if (m.t === 'impacto' && dele && m.seq === dele.seq) {
    dele.impacto = true; dele.noAlvo = m.noAlvo; dele.raspou = !!m.raspou;
    if (boneco && V.temGiro()) { // contra boneco, desviar é inclinar o celular na hora
      const tombo = R.inclinacao(V.giroEm()) - dele.tombo, precisa = R.precisaInclinar(folego, dele.bola.id);
      if (!m.errou) Object.assign(dele, R.desviouInclinando(tombo, dele.lado, precisa), { cansou: Math.abs(tombo) >= precisa });
    }
  }
  if (m.t === 'item' && (m.id === 'lenta' || m.id === 'fumaca')) {
    if (m.id === 'lenta') freado = true; else fumacaAte = agora() + 2800;
    balao(R.FERRAMENTAS[m.id].nome + '!');
  }
  if (m.t === 'tombo' && longe) T.tombar(m.v);
  if (m.t === 'zoa' && ZOEIRAS[m.i]) balao(ZOEIRAS[m.i]);
  if (m.t === 'revanche') { eleQuer = true; talvezRevanche(); }
  if (m.t === 'tchau') { const n = rival.nome; sair(); erro(n + ' saiu da partida.'); }
}
const ZOEIRAS = ['Kkkkkk', 'Foi sorte', 'Chora não', 'Tá com medo?', 'Respeita', 'Mídia demais'];
let balaoFim;
function balao(texto) {
  $('balao').textContent = texto; $('balao').hidden = false; sons.zoa();
  clearTimeout(balaoFim); balaoFim = setTimeout(() => { $('balao').hidden = true; }, 1600);
}
function trocarEstado(novo) { adotar(novo); canal.enviar({ t: 'estado', s: estado }); }
function mudar(tipo, extra) {
  if (dele?.cansou && tipo === 'desviou') folego--;
  adotar((estado.modo === 'paredao' ? R.aplicarParedao : R.aplicar)(estado, tipo, extra));
  canal.enviar({ t: 'estado', s: estado });
}

function adotar(s) {
  if (estado && JSON.stringify(estado) === JSON.stringify(s)) return;
  const comeco = !estado || s.partida !== estado.partida;
  estado = s; minha = dele = undefined; carga = curva = 0;
  if (s.ultimo.tipo !== 'cura') fintou = false;
  if (comeco || s.ultimo.round != null || ['queimou', 'agarrou'].includes(s.ultimo.tipo)) folego = R.FOLEGO;
  if (comeco || s.ultimo.round != null) { usadas = new Set(); ativas = {}; freado = false; fumacaAte = 0; }
  const u = s.ultimo, souAtaque = u.ataque === eu;
  liberaEm = agora() + R.esperaDe(u);
  prazo = liberaEm + R.TEMPO_COM_A_BOLA;
  if (comeco) {
    queroRevanche = eleQuer = false; castigo = 0; recarga = {}; escolhida = 'minha';
    moral = 0; armada = false; sequencia = 0; clipe.zerar(); $('balao').hidden = true;
    conta = { queimou: 0, agarrou: 0, perfeitas: 0, desviou: 0 };
    pintarMao();
    mostrar('jogo'); quadros = tempoJogado = 0;
    if (longe) T.posicionar();
    $('jogo').classList.toggle('paredao', s.modo === 'paredao');
    if (s.modo === 'paredao') recado('Paredão', 'Agarre e desvie. 3 vidas, sem parar', 4000);
    else if (boneco) recado(`Cadê ${rival.nome}?`, V.temGiro() ? 'Gire para mirar. Incline o celular para desviar.' : 'Mire nele. Toque na hora certa para agarrar.', 4000);
    else recado('Afastem-se', `4 passos. ${rival.nome} é ${nomePatente(rival.patente)}`, 3500);
    sons.apito(); falar('bora', .4);
  } else {
    const muro = s.modo === 'paredao';
    let [a, b] = {
      queimou: souAtaque ? ['Queimou!', rival.nome + ' perdeu uma vida'] : ['Queimado!', 'Você perdeu uma vida'],
      agarrou: souAtaque ? [u.perfeita ? 'Perfeita!' : 'Agarrou!', rival.nome + (u.perfeita ? ' volta com bola turbinada' : ' pegou a sua bola')]
        : [u.perfeita ? 'Perfeita!' : 'Agarrou!', u.perfeita ? 'Sua próxima bola sai turbinada' : rival.nome + ' perdeu uma vida'],
      desviou: souAtaque ? [u.raspou ? 'Raspou!' : 'Desviou!', u.raspou ? 'Passou tirando tinta' : 'A bola passou direto'] : [u.raspou ? 'Raspou!' : 'Desviou!', u.raspou ? 'Mais moral para você' : 'A bola é sua'],
      bloqueou: souAtaque ? ['Bloqueou!', rival.nome + ' tinha um escudo'] : ['Bloqueou!', 'O escudo segurou'],
      cura: souAtaque ? ['Refrescou!', 'Uma vida a mais'] : ['Água gelada', rival.nome + ' recuperou uma vida'],
      tempo: souAtaque ? ['Demorou!', 'A bola passou para o outro lado'] : ['A bola é sua'],
    }[u.tipo];
    if (muro && u.tipo !== 'queimou' && u.tipo !== 'cura') b = R.multiplicador(s.combo) > 1 ? `Valendo ${R.multiplicador(s.combo)}×` : '';
    if (boneco && V.temGiro() && !souAtaque && u.tipo === 'desviou' && !folego) b = 'Sem fôlego: agarre a próxima';
    if (u.volta) { recadoVolta = souAtaque ? 'Ela voltou para você' : 'Cuidado, ela voltou para ' + rival.nome; }
    if (u.tipo !== 'cura') { visto[souAtaque ? 'ataque' : 'defesa']++; gravar('queimadaDicas', visto); }
    const venci = u.round === eu, bom = u.tipo === 'queimou' ? souAtaque : u.tipo === 'agarrou' && !souAtaque;
    const apanhei = (u.tipo === 'queimou' || u.tipo === 'agarrou') && !bom;
    if (bom) sequencia++; else if (apanhei) sequencia = 0;
    if (apanhei) bemEm = agora();
    const antesM = moral;
    moral = Math.min(R.MORAL_CHEIA, moral + R.ganhoMoral(u, eu, s.modo));
    if (moral >= R.MORAL_CHEIA && antesM < R.MORAL_CHEIA) setTimeout(sons.cheia, 500);
    recado(a, u.round != null && s.fase === 'jogo' ? `${venci ? 'Você venceu' : rival.nome + ' venceu'} o round` : u.suprema && (bom || apanhei) ? 'Suprema: duas vidas de uma vez' : sequencia > 1 && bom ? sequencia + ' seguidas!' : u.volta ? recadoVolta : b, u.round != null ? 1600 : 850);
    if (u.round != null && s.fase === 'jogo') setTimeout(() => {
      if (estado !== s) return;
      const m = R.MODOS[s.modo] || R.MODOS.normal;
      recado(m.nome, m.texto, 1700); falar(m.fala);
    }, 1600);
    falar(s.fase === 'fim' ? null : u.tipo === 'agarrou' ? (u.perfeita ? 'perfeita' : 'agarrou')
      : u.tipo === 'queimou' ? (sequencia > 2 ? 'fogo' : sequencia === 2 ? 'jogando' : Math.random() < .5 ? 'queimou' : 'toma')
      : u.tipo === 'desviou' ? (u.raspou ? 'raspou' : 'liso') : null);
    const nota = !souAtaque && u.tipo === 'desviou' ? (u.raspou ? 60 : 30) : !bom ? 0
      : s.fase === 'fim' ? 100 : u.suprema ? 90 : u.perfeita ? 80 : u.tipo === 'agarrou' ? 60 : 40 + sequencia * 5;
    clipe.encerrar(nota, a.replace('!', '')).then(() => { if (estado === s && s.fase === 'jogo') gravarLance(); });
    if (u.tipo === 'queimou' ? souAtaque : !souAtaque && u.tipo in conta) conta[u.tipo]++;
    if (u.perfeita && !souAtaque) conta.perfeitas++;
    const meio = [innerWidth / 2, innerHeight / 2];
    if (u.tipo === 'queimou') {
      sons.pancada(); vibrar(souAtaque ? 60 : [120, 50, 120]);
      if (souAtaque) estourar(...meio, 26, ['#FFC233', '#E4472B', '#fff']); else { tremor = 1; clarao = 1; }
    } else if (u.tipo === 'agarrou') {
      sons[u.perfeita ? 'perfeita' : 'agarrou'](); vibrar(60);
      if (!souAtaque) estourar(...meio, u.perfeita ? 40 : 20, ['#FFC233', '#F4EBD3']);
    } else if (u.tipo === 'bloqueou' || u.tipo === 'cura') { sons.agarrou(); vibrar(40); }
    else sons.nada();
  }
  if (s.fase === 'fim') {
    const n = s.partida, muro = s.modo === 'paredao', recorde = ler('queimadaRecorde', 0);
    $('fimTitulo').textContent = s.vencedor === eu ? 'Você venceu!' : rival.nome + ' venceu';
    const venci = s.vencedor === eu;
    batida(false); falar(venci ? 'acabou' : 'perdeu', .5);
    const patenteAntes = R.patente(pontos());
    let ganho = Math.round(((venci ? 30 : 10) + conta.queimou * 2 + conta.agarrou * 4 + conta.perfeitas * 6 + conta.desviou * 2) * (treino ? .5 : 1));
    if (muro) ganho = Math.min(40, Math.round(s.pontos / 4));
    gravar('queimadaPontos', pontos() + ganho);
    const agoraP = R.patente(pontos()), passou = treino && !muro && venci && adv + 1 < T.ADVERSARIOS.length;
    if (treino && !muro && venci && adv >= ler('queimadaTorneio', 0)) gravar('queimadaTorneio', adv + 1);
    if (!treino) { const h = ler('queimadaHistorico', { v: 0, d: 0 }); h[s.vencedor === eu ? 'v' : 'd']++; gravar('queimadaHistorico', h); }
    $('numeros').innerHTML = [['Queimou', conta.queimou], ['Agarrou', conta.agarrou], ['Perfeitas', conta.perfeitas], ['Desviou', conta.desviou]].map(([a, b]) => `<div><b>${b}</b>${a}</div>`).join('');
    $('fimTexto').textContent = `${s.rounds[eu]} a ${s.rounds[1 - eu]} em rounds, mais ${ganho} pontos. ` + (agoraP > patenteAntes ? `Você subiu para ${nomePatente(agoraP)}!`
      : treino ? (venci && !passou ? 'Você zerou o torneio da rua!' : '') : `Vocês já jogaram ${n} ${n === 1 ? 'partida' : 'partidas'} nesta sala.`);
    if (muro) {
      const novo = s.pontos > recorde; if (novo) gravar('queimadaRecorde', s.pontos);
      $('fimTitulo').textContent = novo ? 'Novo recorde!' : 'Fim do paredão';
      $('fimTexto').textContent = `${s.pontos} no paredão. ${novo ? (recorde ? 'O anterior era ' + recorde + '.' : 'Agora tente passar.') : 'Seu recorde é ' + recorde + '.'} Mais ${ganho} pontos de patente.` + (agoraP > patenteAntes ? ` Você subiu para ${nomePatente(agoraP)}!` : '');
    }
    $('copiar').textContent = 'Copiar relatório da partida';
    $('revanche').disabled = false; $('revanche').textContent = passou ? 'Enfrentar ' + T.ADVERSARIOS[adv + 1].nome : muro ? 'De novo' : 'Revanche';
    proximoAdv = passou ? adv + 1 : adv;
    setTimeout(() => { if (estado === s) { pintarLance(); mostrar('fim'); if (!boneco) V.testarPlaca(); if (venci) estourar(innerWidth / 2, innerHeight * .3, 60, B.CORES); } }, 1900);
    sons.apito();
  }
  pintar();
}

let proximoAdv = 0, recadoVolta = '';
// Grava só se o celular estiver dando conta: jogar liso vale mais que o vídeo.
function gravarLance() { if (nitidez > 1) clipe.comecar(); }
function pintarLance() {
  const l = clipe.lance(), v = $('lance');
  if (v.src) { URL.revokeObjectURL(v.src); v.removeAttribute('src'); }
  $('areaLance').hidden = !l;
  if (!l) return;
  v.src = URL.createObjectURL(l.blob); v.play().catch(() => {});
  $('legendaLance').textContent = 'Seu melhor lance: ' + l.legenda;
  $('avisoLance').hidden = !!boneco;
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
  const muro = estado.modo === 'paredao';
  if (muro) $('vidasEle').textContent = 'Recorde ' + Math.max(ler('queimadaRecorde', 0), estado.pontos);
  $('rounds').textContent = muro ? estado.pontos : `${estado.rounds[eu]}×${estado.rounds[1 - eu]}`;
  const velocidade = 1 / R.ritmoDe(estado.ritmo);
  if (estado.fase === 'jogo') batida(true, velocidade);
  if (estado.ultimo.tipo === 'inicio') gravarLance();
  pintarMoral(); pintarItens(); $('nomeBola').textContent = estado.modo === 'sorteio' ? 'Bola surpresa' : B.BOLAS[escolhida].nome;
  $('mao').style.opacity = estado.modo === 'sorteio' ? .35 : 1;
  $('ritmo').textContent = (muro ? `Vale ${R.multiplicador(estado.combo)}× · ` : estado.modo !== 'normal' ? R.nomeModo(estado.modo) + ' · ' : 'Ritmo ') + (1 / R.ritmoDe(estado.ritmo)).toFixed(1).replace('.', ',') + '×';
}

// ---------- mira ----------
const emPixels = c => ({ x: c.x * video.videoWidth, y: c.y * video.videoHeight, w: c.w * video.videoWidth, h: c.h * video.videoHeight });
// Quem está na frente da câmera: a pessoa detectada ou, no torneio, o adversário desenhado.
function olhar() {
  if (!boneco) return { caixas: visao.caixas.map(emPixels), giro: visao.giro, t: visao.t };
  const giro = V.giroEm(), t = agora(), c = T.caixa(boneco, giro, V.temGiro(), video.videoWidth, video.videoHeight, t);
  return { caixas: c ? [c] : [], giro, t };
}
function alvoNaMira() {
  const o = olhar();
  if (agora() - o.t > 700) return null;
  const vw = video.videoWidth, vh = video.videoHeight;
  // A detecção é de alguns instantes atrás: leva o centro da mira de agora para aquela imagem.
  const p = R.projetar(o.giro, R.raio(V.giroEm(), vw / 2, vh / 2, vw, vh), vw, vh);
  return o.caixas.find(c => R.dentro(p, c)) || null;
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
function pintarMoral() {
  const cheia = moral >= R.MORAL_CHEIA, b = $('moral');
  b.disabled = !cheia; b.style.setProperty('--m', moral / R.MORAL_CHEIA);
  b.classList.toggle('pronta', cheia); b.setAttribute('aria-pressed', armada);
  b.firstElementChild.textContent = armada ? 'Suprema armada!' : cheia ? 'Toque para armar a Suprema' : 'Moral';
}
function mini(id, lado, v = visual) {
  const c = document.createElement('canvas'); c.width = c.height = lado;
  c.getContext('2d').drawImage(B.imagem(id, v), 0, 0, lado, lado);
  return c;
}

// ---------- ferramentas ----------
const ICONES = {
  escudo: 'M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z', luva: 'M6 11V6a1.5 1.5 0 013 0V4a1.5 1.5 0 013 0v0a1.5 1.5 0 013 0v2a1.5 1.5 0 013 0v8c0 5-2 8-6 8s-6-2-8-6l-1-3a1.5 1.5 0 013-1z',
  lenta: 'M12 2a10 10 0 100 20 10 10 0 000-20zm1 4v6l4 3-1.4 1.8L11 13V6z', fumaca: 'M7 19a5 5 0 01-1-9.9A6 6 0 0117.6 8 5.5 5.5 0 0117 19z',
  agua: 'M12 2c4 5.500 7 9 7 13a7 7 0 01-14 0c0-4 3-7.500 7-13z', olho: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 11a4 4 0 110-8 4 4 0 010 8z',
};
const icone = id => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${ICONES[id]}"/></svg>`;
function podeUsar(id) {
  if (estado?.fase !== 'jogo' || usadas.has(id) || dele || minha) return false;
  if (id === 'lenta') return estado.bola !== eu;
  if (id === 'agua') return (estado.bola === eu || estado.modo === 'paredao') && estado.vidas[eu] < R.vidasDo(estado.modo);
  return true;
}
function pintarItens() {
  mochila.forEach((id, i) => {
    const b = $('item' + i), pode = podeUsar(id);
    if (mudou('item' + i, id + pode + !!ativas[id])) {
      b.innerHTML = icone(id); b.disabled = !pode; b.classList.toggle('ativa', !!ativas[id]);
      b.setAttribute('aria-label', R.FERRAMENTAS[id].nome);
    }
  });
}
function usar(id) {
  if (!podeUsar(id)) return;
  usadas.add(id); vibrar(30); sons.perfeita();
  if (id === 'agua') return trocarEstado(R.curar(estado, eu));
  if (id === 'lenta' || id === 'fumaca') canal.enviar({ t: 'item', id }); else ativas[id] = true;
  recado(R.FERRAMENTAS[id].nome + '!', { escudo: 'Segura a próxima', luva: 'A próxima é fácil de agarrar', lenta: 'A próxima dele vem devagar', fumaca: 'Tampou a tela dele', olho: 'A próxima não engana' }[id], 900);
  pintarItens();
}
[0, 1].forEach(i => { $('item' + i).onclick = () => usar(mochila[i]); });

function jogar(finta, carregada = false, efeito = 0) {
  if (!minhaVez() || (finta && fintou)) return;
  if (!alvoNaMira()) { recado('Fora da mira', '', 500); sons.nada(); return; }
  const ids = Object.keys(B.BOLAS), surpresa = estado.modo === 'sorteio';
  const bola = B.BOLAS[surpresa ? ids[Math.floor(Math.random() * ids.length)] : escolhida], seq = estado.seq, suprema = armada;
  const lado = finta || bola.id === 'ima' ? 0 : efeito;
  const voo = Math.round(R.tempoVoo(bola, { carregada: finta ? Math.random() < .5 : carregada, ritmo: estado.ritmo, turbo: estado.turbo === eu }) * (freado ? 1.5 : 1));
  if (!finta) freado = false;
  const vw = video.videoWidth, vh = video.videoHeight;
  const b = minha = { ini: agora(), bola, voo, finta, seq, suprema, curva: lado, arte: B.imagem(bola.id, visual), dir: R.raio(V.giroEm(), vw / 2 + R.desvioCurva(lado, vw, vh), vh / 2, vw, vh), reta: R.raio(V.giroEm(), vw / 2, vh / 2, vw, vh) };
  canal.enviar({ t: 'bola', tipo: bola.id, visual, voo, finta, suprema, curva: lado, seq });
  pintarItens();
  sons[suprema ? 'suprema' : 'arremesso'](); vibrar(30);
  if (suprema) falar('suprema');
  if (finta) { fintou = true; prazo += voo; setTimeout(() => { if (minha === b) minha = undefined; }, voo + 100); return; }
  if (suprema) { moral = 0; armada = false; pintarMoral(); }
  for (const id in recarga) if (recarga[id]) recarga[id]--;
  if (!surpresa && bola.id !== 'minha') { recarga[bola.id] = B.RECARGA; escolhida = 'minha'; }
  pintarMao();
  julgar(b);
}

// A bola segue reta para onde foi jogada. Vale onde o adversário está quando ela chega.
async function julgar(b) {
  const chegada = b.ini + b.voo;
  await pausa(b.voo);
  if (longe && minha === b) {
    // Aqui só vale se a mira acompanhou o boneco. Se o outro se inclinou, o celular dele decide.
    const vw = video.videoWidth, vh = video.videoHeight, giro = V.giroEm(), c = T.caixa(boneco, giro, V.temGiro(), vw, vh, agora(), true);
    const errou = !!c && !R.dentro(R.projetar(giro, b.reta, vw, vh), c, b.bola.folga);
    canal.enviar({ t: 'impacto', noAlvo: !errou, errou, suprema: b.suprema, seq: b.seq });
    await pausa(4000);
    if (minha === b) mudar('tempo');
    return;
  }
  let noAlvo = false, raspou = false, vista = 0;
  // Celular lento precisa de mais tempo para ver a imagem da chegada.
  const limite = chegada + Math.min(1800, Math.max(400, visao.ms * 3));
  while (agora() < limite && minha === b) {
    const o = olhar();
    if (o.t >= chegada && o.t !== vista) {
      vista = o.t;
      if (o.caixas.length) {
        const p = R.projetar(o.giro, b.dir, video.videoWidth, video.videoHeight);
        noAlvo = o.caixas.some(c => R.dentro(p, c, b.bola.folga));
        raspou = !noAlvo && o.caixas.some(c => R.dentro(p, c, b.bola.folga + .55));
        break;
      }
    }
    await pausa(10);
  }
  if (minha !== b) return;       // já foi agarrada
  canal.enviar({ t: 'impacto', noAlvo, raspou, suprema: b.suprema, seq: b.seq });
  await pausa(4000);
  if (minha === b) mudar('tempo'); // a resposta se perdeu no caminho
}

function tocar() {
  if (!dele || dele.perdeu) return;
  const t = agora();
  if (t < castigo) { sons.nada(); return; }
  dele.toques.push(t);
  if (dele.finta) return;
  if (dele.bola.espinho) { recado('Espetou!', 'Cacto não se agarra', 900); return mudar('queimou', { suprema: dele.suprema }); }
  const a = R.agarrar(dele.toques, dele.chegadas, dele.janela, t);
  if (a.pegou) return mudar('agarrou', { perfeita: a.perfeita, suprema: dele.suprema });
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
const FORMAS = {
  ponto: p => { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); },
  coracao: p => B.coracao(g, p.x, p.y, p.r * 1.3),
  estrela: p => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? p.r * .45 : p.r * 1.7; g.lineTo(p.x + Math.cos(a) * q, p.y + Math.sin(a) * q); } g.fill(); },
  nota: p => { g.fillRect(p.x - p.r * 1.6, p.y - p.r, p.r * 3.2, p.r * 2); g.fillStyle = '#0E5A2B'; g.beginPath(); g.arc(p.x, p.y, p.r * .6, 0, 7); g.fill(); },
};
const RASTRO = { fogo: ['ponto', ['#FFE14A', '#FF7A14', '#E4472B'], -500], gelo: ['estrela', ['#CFF1FF', '#6FC3FF', '#fff'], 120], coracoes: ['coracao', ['#EE5C9A', '#E4472B'], -200],
  estrelas: ['estrela', ['#FFE14A', '#fff'], 0], grana: ['nota', ['#3FB65F', '#7BE07F'], 500] };
function soltarRastro(tipo, x, y, r, t) {
  if (calmo || tipo === 'sombra' || pedacos.length > 140) return;
  const a = Math.random() * 7, px = x + Math.cos(a) * r * 1.02, py = y + Math.sin(a) * r * 1.02; // na borda, para não tapar a bola
  const [forma, cores, peso] = RASTRO[tipo] || ['ponto', [`hsl(${t / 3 % 360} 95% 60%)`], 0];
  pedacos.push({ x: px, y: py, vx: Math.cos(a) * 45, vy: Math.sin(a) * 45, r: 4 + r * .11, vida: .8, peso, forma, cor: cores[Math.floor(Math.random() * cores.length)] });
}

// A fantasia do adversário vai na cabeça dele, seguindo a pessoa detectada.
let cabeca;
function vestirAdversario(giro, naTela, vw, vh, k, t, dt) {
  const id = rival?.visual?.fantasia;
  if (!id || id === 'nenhuma') return;
  const maior = t - visao.t < 700 && visao.caixas.map(emPixels).sort((a, b) => b.h - a.h)[0];
  if (!maior) { cabeca = null; return; }
  const p = naTela(R.projetar(giro, R.raio(visao.giro, maior.x + maior.w / 2, maior.y + maior.h * .015, vw, vh), vw, vh));
  if (!p) return;
  // de corpo inteiro a cabeça tem perto de 1/11 da altura em largura; de perto, quem manda é o corpo
  const q = Math.min(maior.h * .09, maior.w * .5) * k * 1.15, m = 1 - Math.exp(-dt / 50);
  cabeca = cabeca ? { x: cabeca.x + (p.x - cabeca.x) * m, y: cabeca.y + (p.y - cabeca.y) * m, q: cabeca.q + (q - cabeca.q) * m } : { ...p, q };
  B.vestir(g, id, cabeca.x, cabeca.y, cabeca.q);
}

// Fogo em volta da Suprema
function chamas(x, y, r, t, opaca = 1) {
  if (opaca <= 0) return;
  g.globalAlpha = Math.min(1, opaca);
  const brilho = g.createRadialGradient(x, y, r * .7, x, y, r * 1.7);
  brilho.addColorStop(0, 'rgba(255,225,74,.95)'); brilho.addColorStop(.35, 'rgba(255,122,20,.75)'); brilho.addColorStop(1, 'rgba(228,71,43,0)');
  g.fillStyle = brilho; g.beginPath(); g.arc(x, y, r * 1.7, 0, 7); g.fill();
  // labaredas subindo
  for (let i = 0; i < 7; i++) {
    const px = x + (i - 3) * r * .3, alt = r * (1.45 + .35 * Math.sin(t / 55 + i * 2.1) - Math.abs(i - 3) * .16);
    g.fillStyle = i % 2 ? '#FFE14A' : '#FF7A14';
    g.beginPath(); g.moveTo(px - r * .24, y); g.quadraticCurveTo(px - r * .2, y - alt * .6, px + Math.sin(t / 80 + i) * r * .15, y - alt); g.quadraticCurveTo(px + r * .2, y - alt * .6, px + r * .24, y); g.fill();
  }
  g.globalAlpha = 1;
}
function aro(x, y, r, cor, grossura, opaca = 1) {
  g.globalAlpha = Math.max(0, Math.min(1, opaca)); g.strokeStyle = cor; g.lineWidth = grossura;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1;
}

function quadro() {
  requestAnimationFrame(quadro);
  const t = agora(), antesDe = antes, dt = Math.min(50, t - antes); antes = t;
  // Se o celular não acompanha, desenha com menos nitidez para continuar liso.
  if (nitidez > 1 && !$('jogo').hidden) { lentos = Math.max(0, lentos + (dt > 24 ? 1 : -0.5)); if (lentos > 40) { nitidez = nitidez > 1.5 ? 1.5 : 1; lentos = 0; } }
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, nitidez);
  if (tela.width !== Math.round(W * d) || tela.height !== Math.round(H * d)) { tela.width = Math.round(W * d); tela.height = Math.round(H * d); }
  g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
  if (!estado || $('jogo').hidden) return;
  if (estado.fase === 'jogo') { quadros++; tempoJogado += t - antesDe; }
  if (tremor > 0) { tremor -= dt / 350; if (!calmo) g.translate((Math.random() - .5) * 26 * tremor, (Math.random() - .5) * 26 * tremor); }

  const vw = video.videoWidth || 1, vh = video.videoHeight || 1, k = Math.max(W / vw, H / vh), giro = V.giroEm();
  const naTela = p => p && { x: (p.x - vw / 2) * k + W / 2, y: (p.y - vh / 2) * k + H / 2 };
  const ataque = estado.fase === 'jogo' && estado.bola === eu;
  const alvo = ataque && alvoNaMira();

  // adversário desenhado
  if (boneco) {
    const lado = T.tombado(t), a = boneco, c = T.caixa(a, giro, V.temGiro(), vw, vh, t), p = c && naTela({ x: c.x + c.w / 2, y: c.y + c.h / 2 });
    if (p) T.desenhar(g, a, p.x, p.y, c.h * k, t, { bola: estado.bola !== eu && !dele && estado.fase === 'jogo' ? B.imagem('minha', longe ? rival.visual : B.VISUAL_INICIAL) : null, fuiBem: t - bemEm < 1300 && bemEm > 0, inclina: (lado - (V.temGiro() ? R.inclinacao(giro) : 0)) * Math.PI / 180 });
    if (!p || p.x < 20 || p.x > W - 20) { // seta para o lado mais perto
      const d = T.direcao(a, giro, V.temGiro(), vw, vh, t), l = giro[0] * d[0] + giro[3] * d[1] + giro[6] * d[2] < 0 ? -1 : 1, x = W / 2 + l * (W / 2 - 34);
      g.fillStyle = '#FFC233'; g.strokeStyle = '#33260a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + l * 22, H * .45); g.lineTo(x - l * 14, H * .45 - 30); g.lineTo(x - l * 14, H * .45 + 30); g.closePath(); g.stroke(); g.fill();
    }
  }

  if (!boneco) vestirAdversario(giro, naTela, vw, vh, k, t, dt);

  // mira: a bola escolhida já aparece no centro
  if (ataque && !minha) {
    const cheia = carga ? Math.min(1, (t - carga) / R.CARGA) : 0;
    aro(W / 2, H / 2, alvo ? 36 : 44, alvo ? '#FFC233' : '#fff', alvo ? 6 : 3);
    if (armada) chamas(W / 2, H * .5 + 78, 30, t);
    if (estado.modo !== 'sorteio') bola(B.imagem(escolhida, visual), W / 2, H * .5 + 78, 24 + cheia * 8);
    else { g.fillStyle = '#FFC233'; g.font = '44px Bungee, sans-serif'; g.textAlign = 'center'; g.fillText('?', W / 2, H * .5 + 94); }
    if (curva) { const f = W / 2 + R.desvioCurva(curva, vw, vh) * k; g.strokeStyle = '#fff'; g.lineWidth = 6; g.setLineDash([4, 14]); g.lineCap = 'round'; g.beginPath(); g.moveTo(W / 2, H * .5 + 60); g.quadraticCurveTo(f + curva * 60, H * .5 + 40, f, H / 2); g.stroke(); g.setLineDash([]); aro(f, H / 2, 13, '#fff', 6); }
    g.fillStyle = alvo ? '#FFC233' : '#fff'; g.beginPath(); g.arc(W / 2, H / 2, 4, 0, 7); g.fill();
    if (cheia) { g.strokeStyle = '#E4472B'; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, H / 2, 48, -Math.PI / 2, -Math.PI / 2 + cheia * Math.PI * 2); g.stroke(); }
    const c = alvo && naTela(R.projetar(giro, R.raio(olhar().giro, alvo.x + alvo.w / 2, alvo.y + alvo.h / 2, vw, vh), vw, vh));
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
      const abre = (minha.curva || 0) * Math.sin(e * Math.PI) * W * .22;
      const some = minha.finta ? 1 - (f - R.FIM_DA_FINTA) * 10 : 1 - (f - 1) * 8;
      if (opaca === 1) soltarRastro(visual.rastro, p.x + abre, p.y + (1 - e) * (1 - e) * H * .35 - Math.sin(e * Math.PI) * 40, W * (.2 - .165 * e), t);
      if (minha.suprema && opaca === 1) chamas(p.x + abre, p.y + (1 - e) * (1 - e) * H * .35 - Math.sin(e * Math.PI) * 40, W * (.24 - .18 * e), t, some);
      bola(minha.arte, p.x + abre + (minha.bola.id === 'raio' ? Math.sin(e * 15) * 50 * (1 - e) : 0),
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
        const p = B.trajeto(tipo.id, Math.max(0, fi - j * .035), dele.lado);
        if (!j && p.alfa * some > .5 && fi <= 1) soltarRastro(dele.visual.rastro, x + p.dx * W * .32, y, alvoR * (.07 + .93 * p.escala), t);
        if (dele.suprema && !j) chamas(x + p.dx * W * .32, y, alvoR * (.07 + .93 * p.escala) * 1.05, t, p.alfa * some * (fi > 1 ? 1 - (fi - 1) * 4 : 1));
        bola(dele.falsa && fi < .72 ? dele.falsa : dele.arte, x + p.dx * W * .32, y, alvoR * (.07 + .93 * p.escala), p.alfa * some * (fi > 1 ? 1 - (fi - 1) * 4 : 1) * (j ? .2 : 1), (fi - j * .035) * 6);
      }
    });
    const perto = Math.max(0, 1 - Math.abs(t - (dele.chegadas[dele.toques.length] ?? 0)) / dele.janela);
    aro(x, y, alvoR, t < castigo || dele.perdeu ? '#9aa' : dele.olho && dele.finta ? '#fff' : dele.falsa && f < .72 ? '#FFC233' : dele.suprema ? '#FF8A1F' : tipo.cor, 7 + perto * 8, some);
    if (dele.olho || tipo.espinho) { g.font = '26px Bungee, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#000'; g.fillStyle = '#fff'; const m = dele.olho && dele.finta ? 'É finta!' : tipo.espinho ? 'Não toque!' : 'É de verdade'; g.strokeText(m, x, y - alvoR - 22); g.fillText(m, x, y - alvoR - 22); }
    if (tipo.gemea && !dele.perdeu) for (let i = 0; i < 2; i++) { g.fillStyle = i < dele.toques.length ? tipo.cor : 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(x - 16 + i * 32, y + alvoR + 28, 9, 0, 7); g.fill(); }

    if (dele.finta && f >= R.FIM_DA_FINTA) {
      if (dele.toques.length) { castigo = t + R.CASTIGO_FINTA; recado('Era finta!', 'Você não agarra por 3 segundos', 1100); sons.pancada(); vibrar(120); falar('finta'); }
      else recado('Era finta!', '', 500);
      dele = undefined;
    } else if (dele.impacto && (dele.perdeu || R.agarrar(dele.toques, dele.chegadas, dele.janela, t).fim)) {
      if (dele.noAlvo && ativas.escudo) { ativas.escudo = false; mudar(dele.suprema ? 'queimou' : 'bloqueou'); }
      else mudar(dele.noAlvo ? 'queimou' : 'desviou', { raspou: dele.raspou, suprema: dele.suprema, volta: tipo.volta });
    } else if (t > ini + voo + 6000) dele = undefined;
  }

  if (t < fumacaAte) {
    const some = Math.min(1, (fumacaAte - t) / 600);
    for (let i = 0; i < 11; i++) {
      const px = W * (.5 + .34 * Math.sin(i * 2.4 + t / 1700)), py = H * (.42 + .2 * Math.cos(i * 1.7 + t / 1400)), q = W * .42;
      const n = g.createRadialGradient(px, py, 0, px, py, q); n.addColorStop(0, 'rgba(214,214,206,.9)'); n.addColorStop(1, 'rgba(190,190,184,0)');
      g.globalAlpha = some; g.fillStyle = n; g.fillRect(px - q, py - q, q * 2, q * 2);
    }
    g.globalAlpha = 1;
  }

  // estilhaços e clarão
  if (pedacos.length) {
    const s = dt / 1000;
    for (const p of pedacos) { p.vida -= s * 1.6; p.vy += (p.peso ?? 1500) * s; p.x += p.vx * s; p.y += p.vy * s; g.globalAlpha = Math.max(0, Math.min(1, p.vida)); g.fillStyle = p.cor; (FORMAS[p.forma] || FORMAS.ponto)(p); }
    g.globalAlpha = 1; pedacos = pedacos.filter(p => p.vida > 0);
  }
  if (clarao > 0) { clarao -= dt / 450; g.globalAlpha = Math.max(0, clarao * .5); g.fillStyle = '#E4472B'; g.fillRect(-30, -30, W + 60, H + 60); g.globalAlpha = 1; }

  if (ataque && !minha && t > prazo) return mudar('tempo');

  // textos e botões
  const falta = Math.ceil((prazo - t) / 1000);
  if (t > recadoAte) {
    if (estado.fase === 'fim') recado('', '', 0);
    else if (!treino && t - ultimoSinal > 5000) recado('Sem sinal', 'Esperando ' + rival.nome + ' voltar', 300);
    else if (visao.erro && !boneco) recado('Câmera travou', 'Feche e abra o jogo de novo', 300);
    else if (ataque && !minha) recado(t < liberaEm ? 'A bola é sua' : alvo ? 'Na mira' : boneco ? 'Mire nele' : 'Mire no corpo', t < liberaEm ? '' : estado.turbo === eu ? 'Turbinada!' : falta <= 3 ? falta + (falta === 1 ? ' segundo' : ' segundos') : visto.ataque < 3 ? 'Toque no botão. Segure para sair rápida' : visto.ataque < 7 ? 'Arraste o botão para o lado: sai com curva' : '', 0);
    else if (!ataque && !dele) recado(t < castigo ? 'Só desvie!' : boneco && V.temGiro() && !folego ? 'Agarre!' : 'Defenda', boneco && V.temGiro() && !folego ? 'Você está sem fôlego para desviar' : visto.defesa < 3 ? 'Toque quando a bola encher o círculo' : visto.defesa < 6 ? (boneco ? 'Ou incline o celular para desviar' : 'Ou dê um passo para o lado') : '', 0);
    else recado('', '', 0);
  }
  pintarItens();
  const pode = minhaVez() && !!alvo, cheia = !!carga && t - carga >= R.CARGA;
  if (mudou('ataque', ataque)) $('botoes').style.visibility = ataque ? 'visible' : 'hidden';
  const podeZoar = !ataque && !dele && estado.fase === 'jogo';
  if (mudou('zoeira', podeZoar)) $('zoeira').style.visibility = podeZoar ? 'visible' : 'hidden';
  if (mudou('pode', pode)) $('arremessar').style.opacity = pode ? 1 : .55;
  if (mudou('finta', !pode || fintou)) $('fintar').disabled = !pode || fintou;
  if (mudou('carga', carga ? Math.min(1, (t - carga) / R.CARGA) : 0)) $('arremessar').style.setProperty('--carga', ultimos.carga);
  if (mudou('forte', cheia)) $('arremessar').classList.toggle('forte', cheia);
  if (mudou('tecnico', boneco ? (V.temGiro() ? `Fôlego: ${folego} ${folego === 1 ? 'desvio' : 'desvios'}` : 'Sem giroscópio: só agarrando') : `detecção ${visao.ms} ms (${visao.tipo}) · ` + (V.temGiro() ? 'giro ok' : 'sem giro'))) $('estado').textContent = ultimos.tecnico;
  const [grande, pequeno] = recadoAtual.split('|');
  clipe.capturar(video, tela, { eu: $('eu').textContent, ele: rival?.nome || '', placar: $('rounds').textContent, recado: grande, pequeno }, t);
}
let caixa;
requestAnimationFrame(quadro);

// Repete o estado a cada segundo: conserta mensagem perdida e avisa que estou aqui.
setInterval(() => {
  if (!canal || !rival || !estado) return;
  canal.enviar({ t: 'estado', s: estado });
  if (queroRevanche && estado.fase === 'fim') canal.enviar({ t: 'revanche' });
}, 1000);

// À distância, mostra ao outro para que lado eu me inclinei.
let avisado = 0;
setInterval(() => {
  if (!longe || !rival || !V.temGiro()) return;
  const v = dele ? Math.round(R.inclinacao(V.giroEm()) - dele.tombo) : 0;
  if (v !== avisado) { avisado = v; canal.enviar({ t: 'tombo', v }); }
}, 130);

// ---------- botões ----------
$('criarLonge').onclick = () => preparar('criarLonge');
$('paredao').onclick = () => { solo = 'paredao'; preparar('treino'); };
$('copiar').onclick = async () => {
  const texto = ['Queimada', `modo: ${longe ? 'à distância' : solo === 'paredao' && treino ? 'paredão' : treino ? 'torneio ' + (adv + 1) : 'mesmo lugar'}`,
    `placar: ${$('rounds').textContent}`, `detecção: ${boneco ? 'não usa' : visao.ms + ' ms ' + visao.tipo}`, `giro: ${V.temGiro() ? 'ok' : 'não'}`,
    `quadros por segundo: ${Math.round(quadros / Math.max(1, tempoJogado) * 1000)}`, `câmera: ${video.videoWidth}x${video.videoHeight}`,
    `números: ${Object.values(conta).join('/')}`, `navegador: ${navigator.userAgent}`].join('\n');
  try { await navigator.clipboard.writeText(texto); $('copiar').textContent = 'Copiado. É só colar na conversa'; }
  catch { $('copiar').textContent = 'O navegador não deixou copiar'; }
};
$('criar').onclick = () => preparar('criar');
$('treinar').onclick = () => { $('recorde').textContent = ler('queimadaRecorde', 0) ? `Seu recorde é ${ler('queimadaRecorde', 0)}.` : 'Quanto você aguenta?'; pintarTorneio(); mostrar('torneio'); $('torneio').scrollTop = 0; };
$('fecharTorneio').onclick = () => mostrar('inicio');
function pintarTorneio() {
  const venceu = ler('queimadaTorneio', 0);
  $('adversarios').replaceChildren(...T.ADVERSARIOS.map((a, i) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), s = document.createElement('span'), n = document.createElement('b');
    c.width = 132; c.height = 168;
    b.disabled = i > venceu; if (b.disabled) c.style.filter = 'brightness(0)';
    T.desenhar(c.getContext('2d'), a, 66, 88, 150, 0, {});
    n.textContent = a.nome; s.append(n, b.disabled ? 'Vença o anterior para liberar.' : i < venceu ? a.frase + ' Vencido!' : a.frase);
    b.append(c, s); b.onclick = () => { solo = 0; adv = i; preparar('treino'); };
    return b;
  }));
}
$('moral').onclick = () => { if (moral >= R.MORAL_CHEIA) { armada = !armada; pintarMoral(); vibrar(30); } };
$('zoeira').replaceChildren(...ZOEIRAS.map((z, i) => {
  const b = document.createElement('button'); b.textContent = z;
  b.onclick = () => { if (agora() - ultimaZoada < 1200) return; ultimaZoada = agora(); canal?.enviar({ t: 'zoa', i }); recado(z, '', 600); };
  return b;
}));
let calado = ler('queimadaMudo', false);
function pintarSom() { $('som').textContent = calado ? 'Som desligado' : 'Som ligado'; silenciar(calado); }
$('som').onclick = () => { calado = !calado; gravar('queimadaMudo', calado); pintarSom(); };
pintarSom();
$('postarLance').onclick = () => clipe.postar(clipe.lance().blob, 'Olha esse lance na Queimada');
$('postarPlacar').onclick = async () => clipe.postar(await clipe.cartao({
  titulo: estado.modo === 'paredao' ? 'Duvido passar' : estado.vencedor === eu ? 'Vitória!' : 'Quero revanche', eu: meuNome(), ele: rival.nome, placar: $('rounds').textContent,
  numeros: [['Queimou', conta.queimou], ['Agarrou', conta.agarrou], ['Perfeitas', conta.perfeitas], ['Desviou', conta.desviou]],
  patente: nomePatente(R.patente(pontos())), bola: B.imagem('minha', visual) }), (estado.modo === 'paredao' ? `Fiz ${estado.pontos} no Paredão da Queimada. Duvido você passar: ` : 'Vem de Queimada: ') + location.origin + location.pathname);
$('entrar').onclick = () => R.codigoValido($('codigo').value.trim()) ? preparar('entrar') : erro('O código da sala tem 4 ou 5 letras.');
$('cancelar').onclick = $('sair').onclick = $('sairFim').onclick = sair;
$('convidar').onclick = async () => {
  const url = `${location.origin}${location.pathname}?sala=${codigo}`;
  try {
    if (navigator.share) await navigator.share({ title: 'Queimada', text: longe ? 'Te desafio na queimada, cada um na sua casa. Entra aqui:' : 'Te desafio na queimada. Entra aqui:', url });
    else { await navigator.clipboard.writeText(url); $('convidar').textContent = 'Link copiado'; }
  } catch {}
};
$('revanche').onclick = () => {
  if (treino) { if (solo !== 'paredao') adv = proximoAdv; return comecarTreino(); }
  queroRevanche = true;
  $('revanche').disabled = true; $('revanche').textContent = 'Esperando ' + rival.nome;
  canal.enviar({ t: 'revanche' });
  talvezRevanche();
};
const botao = $('arremessar');
// Dá para segurar antes de a vez abrir: ela sai assim que soltar.
botao.onpointerdown = e => { if (estado?.fase === 'jogo' && estado.bola === eu && !minha) { botao.setPointerCapture(e.pointerId); carga = agora(); dedoX = e.clientX; curva = 0; } };
botao.onpointermove = e => { if (!carga) return; const d = e.clientX - dedoX, c = Math.abs(d) > 34 ? Math.sign(d) : 0; if (c !== curva) { curva = c; vibrar(12); } };
botao.onpointerup = () => { if (carga) { const forte = agora() - carga >= R.CARGA; const c = curva; carga = curva = 0; jogar(false, forte, c); } };
botao.onpointercancel = () => { carga = curva = 0; };
$('fintar').onclick = () => jogar(true);
$('mao').onpointerdown = e => {
  const b = e.target.closest('button');
  if (b && !b.disabled) { escolhida = b.dataset.id; pintarMao(); }
};

// ---------- minhas bolas ----------
function amostraFantasia(id) {
  const c = document.createElement('canvas'); c.width = c.height = 88; const d = c.getContext('2d');
  d.fillStyle = '#E9B48A'; d.beginPath(); d.arc(44, 56, 24, 0, 7); d.fill();
  d.fillStyle = '#15100E'; for (const x of [35, 53]) { d.beginPath(); d.arc(x, 55, 3, 0, 7); d.fill(); }
  B.vestir(d, id, 44, 35, 42); return c;
}
function fichas(campo, lista, atual, p, desenho) {
  $(campo).replaceChildren(...Object.entries(lista).map(([id, nome]) => {
    const b = document.createElement('button'), falta = (B.PRECO[id] || 0) - p;
    if (desenho) b.append(desenho(id));
    b.append(falta > 0 ? `${B.PRECO[id]} pontos` : nome);
    b.disabled = falta > 0; b.setAttribute('aria-label', falta > 0 ? `${nome}, libera com ${B.PRECO[id]} pontos` : nome);
    b.dataset.v = id; b.setAttribute('aria-pressed', id === atual); return b;
  }));
}
let tema = ler('queimadaTema', 'quadra');
function vestirTema() { if (!Object.hasOwn(B.TEMAS, tema)) tema = 'quadra'; document.documentElement.dataset.tema = tema; }
vestirTema();
function pintarVestiario() {
  const eu2 = document.createElement('canvas'); eu2.width = 200; eu2.height = 256;
  T.desenhar(eu2.getContext('2d'), T.bonecoDe({ nome: '', visual }), 100, 142, 200, 0, { bola: B.imagem('minha', visual) });
  $('provador').replaceChildren(mini('minha', 256), eu2);
  for (const [campo, lista] of [['cor', B.CORES], ['cor2', B.CORES], ['pele', B.PELES], ['cabelo', B.CABELOS]]) $(campo).replaceChildren(...lista.map((c, i) => {
    const b = document.createElement('button');
    b.style.background = c; b.dataset.v = c; b.setAttribute('aria-label', 'Cor ' + (i + 1)); b.setAttribute('aria-pressed', visual[campo] === c);
    return b;
  }));
  const p = pontos();
  for (const [campo, lista, icone] of [['estampa', B.ESTAMPAS, id => mini('minha', 88, { ...visual, estampa: id, letras: '' })], ['rastro', B.RASTROS], ['fantasia', B.FANTASIAS, amostraFantasia]])
    fichas(campo, lista, visual[campo], p, icone);
  fichas('tema', B.TEMAS, tema, p, id => { const a = document.createElement('i'); a.className = 'amostra'; a.dataset.tema = id; return a; });
  $('ferramentas').replaceChildren(...Object.entries(R.FERRAMENTAS).map(([id, f]) => {
    const b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'), n = document.createElement('b');
    i.className = 'icone'; i.innerHTML = icone(id); n.textContent = f.nome; t.append(n, f.texto);
    b.dataset.v = id; b.setAttribute('aria-pressed', mochila.includes(id)); b.append(i, t); return b;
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
['cor', 'cor2', 'estampa', 'rastro', 'fantasia', 'pele', 'cabelo'].forEach(trocar);
$('tema').onclick = e => { const b = e.target.closest('button'); if (!b) return; tema = b.dataset.v; gravar('queimadaTema', tema); vestirTema(); pintarVestiario(); };
$('ferramentas').onclick = e => {
  const id = e.target.closest('button')?.dataset.v;
  if (!id || mochila.includes(id)) return;
  mochila = [...mochila, id].slice(-R.NA_MOCHILA); gravar('queimadaMochila', mochila); pintarVestiario();
};
$('abas').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $('abas').children) { const sim = x === b; x.setAttribute('aria-selected', sim); $(x.dataset.v).hidden = !sim; }
  $('vestiario').scrollTop = 0;
};
$('letras').value = visual.letras;
$('letras').oninput = () => { visual = B.limparVisual({ ...visual, letras: $('letras').value }); $('letras').value = visual.letras; gravar('queimadaVisual', visual); pintarVestiario(); };
$('especiais').onclick = e => {
  const id = e.target.closest('button')?.dataset.v;
  if (!id || mao.includes(id)) return;
  mao = [...mao, id].slice(-B.NA_MAO); gravar('queimadaMao', mao); pintarVestiario();
};
$('abrirBolas').onclick = () => { pintarVestiario(); mostrar('vestiario'); $('vestiario').scrollTop = 0; };
$('fecharBolas').onclick = () => mostrar('inicio');
document.fonts.load('100px Bungee').finally(pintarVestiario);
pintarHistorico();
$('jogo').addEventListener('pointerdown', e => { if (!e.target.closest('#sair, #som, #mao, #moral, .item')) tocar(); });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { batida(false); clipe.parar(); } if (!document.hidden) { navigator.wakeLock?.request('screen').catch(() => {}); video.play().catch(() => {}); } });

try { $('nome').value = localStorage.queimadaNome || ''; } catch {}
const convite = new URLSearchParams(location.search).get('sala');
if (R.codigoValido(convite)) {
  $('codigo').value = convite.toUpperCase();
  $('chamada').textContent = 'Você foi desafiado. Toque em Entrar.';
  $('criar').className = $('criarLonge').className = 'vazado'; $('entrar').className = 'cheio';
  $('salas').before($('porCodigo'));
}
