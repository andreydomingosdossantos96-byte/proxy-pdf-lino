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

// Adversário do treino. Fica melhor a cada partida e fala as mesmas mensagens de um jogador.
export function abrirTreino(receber, R, B) {
  let estado, timers = [];
  const depois = (ms, f) => timers.push(setTimeout(f, ms));
  const responder = m => receber({ ...m, de: 'robo' });
  const nivel = () => Math.min(5, estado.partida - 1);
  const visual = { ...B.VISUAL_INICIAL, cor: '#7B4BD6', cor2: '#FFC233', estampa: 'estrela' };
  const arremessar = jaFintou => {
    const seq = estado.seq, finta = !jaFintou && Math.random() < 0.3;
    const ids = Object.keys(B.BOLAS), tipo = ids[Math.floor(Math.random() * ids.length)];
    const voo = R.tempoVoo(B.BOLAS[tipo], { carregada: Math.random() < 0.4 + nivel() * 0.1, ritmo: estado.ritmo, turbo: estado.turbo === 1 });
    responder({ t: 'bola', tipo, visual, voo, finta, seq });
    if (finta) depois(voo + 250, () => arremessar(true));
    else depois(voo, () => responder({ t: 'impacto', noAlvo: true, seq }));
  };
  return {
    enviar(m) {
      if (m.t === 'estado') {
        if (estado?.seq === m.s.seq) return;
        estado = m.s;
        timers.forEach(clearTimeout); timers = [];
        if (estado.fase === 'jogo' && estado.bola === 1) depois(R.esperaDe(estado.ultimo) + 300 + Math.random() * 1500, () => arremessar(false));
      }
      if (m.t === 'impacto') {
        const base = estado;
        depois(120, () => {
          const pegou = Math.random() < 0.25 + nivel() * 0.08;
          responder({ t: 'estado', s: R.aplicar(base, pegou ? 'agarrou' : m.noAlvo ? 'queimou' : 'desviou', pegou && Math.random() < 0.3) });
        });
      }
      if (m.t === 'revanche') depois(300, () => responder({ t: 'revanche' }));
    },
    fechar() { timers.forEach(clearTimeout); },
  };
}
