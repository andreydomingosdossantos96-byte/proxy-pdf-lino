// Canal entre os dois celulares. Só passam mensagens curtas do jogo; nada é gravado.
// Usa o tempo real do projeto Supabase já existente. Para separar de vez, troque URL e CHAVE.
const URL_SB = 'https://xsqzssactzamewoelosj.supabase.co';
const CHAVE = 'sb_publishable_CLChKZN9UY5z9TlBj_NNnA_XSE9blUA'; // pública por natureza

// Fica na aba, para quem recarregar a página voltar para a mesma partida.
export const meuId = (() => {
  const novo = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now();
  try { return sessionStorage.queimadaId ||= novo; } catch { return novo; }
})();

function carregarBiblioteca() {
  if (window.supabase) return Promise.resolve();
  return new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = new URL('./lib/supabase.js', import.meta.url).href;
    s.onload = ok; s.onerror = () => falha(new Error('rede'));
    document.head.append(s);
  });
}

let cliente;
export async function abrirCanal(codigo, receber) {
  await carregarBiblioteca();
  cliente ||= window.supabase.createClient(URL_SB, CHAVE, { auth: { persistSession: false } });
  const canal = cliente.channel('queimada-' + codigo);
  canal.on('broadcast', { event: 'm' }, ({ payload }) => {
    if (payload && payload.de !== meuId) receber(payload);
  });
  await new Promise((ok, falha) => {
    const limite = setTimeout(() => falha(new Error('rede')), 12000);
    canal.subscribe(st => { if (st === 'SUBSCRIBED') { clearTimeout(limite); ok(); } });
  });
  return {
    enviar: m => canal.send({ type: 'broadcast', event: 'm', payload: { ...m, de: meuId } }),
    fechar: () => cliente.removeChannel(canal),
  };
}

// Adversário do torneio. Fala as mesmas mensagens de um jogador de verdade.
export function abrirTreino(receber, R, B, adv, fugir) {
  let estado, timers = [], tonto = false, jogadas = 0, freado = false, fumaca = false, ultima;
  const depois = (ms, f) => timers.push(setTimeout(f, ms));
  const sorte = p => Math.random() < p;
  const responder = m => receber({ ...m, de: 'robo' });
  const visual = { ...B.VISUAL_INICIAL, cor: '#7B4BD6', cor2: '#FFC233', estampa: 'estrela' };
  const arremessar = jaFintou => {
    adv.nivel = estado.ritmo;
    const seq = estado.seq, finta = !jaFintou && sorte(adv.finta), suprema = jogadas > 3 && sorte(adv.suprema);
    const ids = estado.modo === 'sorteio' ? Object.keys(B.BOLAS) : adv.bolas, tipo = ids[Math.floor(Math.random() * ids.length)];
    const voo = Math.round(R.tempoVoo(B.BOLAS[tipo], { carregada: sorte(adv.forte), ritmo: estado.ritmo, turbo: estado.turbo === 1 }) * (freado ? 1.5 : 1));
    const curva = !finta && tipo !== 'ima' && sorte(adv.curva || 0) ? (sorte(.5) ? 1 : -1) : 0, torto = fumaca && sorte(.6);
    responder({ t: 'bola', tipo, visual, voo, finta, suprema, curva, seq });
    if (!finta) freado = fumaca = false;
    if (finta) depois(voo + 250, () => arremessar(true));
    else depois(voo, () => responder({ t: 'impacto', noAlvo: !torto, errou: torto, seq }));
  };
  return {
    enviar(m) {
      if (m.t === 'estado') {
        if (estado?.seq === m.s.seq) return;
        estado = m.s; tonto = false; jogadas++;
        timers.forEach(clearTimeout); timers = [];
        const u = estado.ultimo, marcou = u.tipo === 'queimou' && u.ataque === 1 || u.tipo === 'agarrou' && u.ataque === 0;
        if (marcou && sorte(.4)) depois(700, () => responder({ t: 'zoa', i: Math.floor(Math.random() * 6) }));
        if (estado.fase === 'jogo' && estado.bola === 1) depois(adv.pressa && u.tipo !== 'inicio' ? 750 + Math.random() * 500 : R.esperaDe(u) + 400 + Math.random() * 1500, () => arremessar(false));
      }
      if (m.t === 'bola') {
        ultima = B.BOLAS[m.tipo];
        // quem cai na finta fica sem reação na bola seguinte
        if (m.finta) { if (sorte(.55)) { tonto = true; fugir(m.voo * .5); } }
        else if (!tonto && sorte(adv.desvia)) fugir(Math.max(0, m.voo - 330));
      }
      if (m.t === 'item') { if (m.id === 'lenta') freado = true; if (m.id === 'fumaca') { fumaca = tonto = true; } }
      if (m.t === 'impacto') {
        const base = estado, tocou = !tonto && sorte(adv.pega * (m.suprema ? .5 : 1)), pegou = tocou && !ultima?.espinho && sorte(ultima?.disfarce ? .6 : 1);
        depois(90, () => responder({ t: 'estado', s: R.aplicar(base, pegou ? 'agarrou' : m.noAlvo ? 'queimou' : 'desviou',
          { perfeita: pegou && sorte(.3), raspou: !pegou && !m.noAlvo && m.raspou, suprema: m.suprema, volta: ultima?.volta }) }));
      }
    },
    fechar() { timers.forEach(clearTimeout); },
  };
}
