// Motor do robô simulado. Decide no fechamento de uma hora e executa na abertura da seguinte,
// para nunca usar informação que ainda não existia.
(function (root) {
  const sma = (c, n) => {
    const r = new Array(c.length).fill(null); let s = 0;
    for (let i = 0; i < c.length; i++) { s += c[i]; if (i >= n) s -= c[i - n]; if (i >= n - 1) r[i] = s / n; }
    return r;
  };
  const rsi = (c, n) => {
    const r = new Array(c.length).fill(null); let g = 0, l = 0;
    for (let i = 1; i < c.length; i++) {
      const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0);
      if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; }
      if (i >= n) r[i] = g + l === 0 ? 50 : 100 * g / (g + l);
    }
    return r;
  };
  const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // Cada estratégia devolve, hora a hora: 1 = quero estar comprado, 0 = quero estar fora, null = mantém como está
  const signals = {
    media(c, p) { const a = sma(c, p.fast), b = sma(c, p.slow); return c.map((_, i) => b[i] === null ? 0 : a[i] > b[i] ? 1 : 0); },
    rsi(c) { const r = rsi(c, 14); return r.map(v => v === null ? 0 : v < 30 ? 1 : v > 55 ? 0 : null); },
    moeda(c, p) { const f = rng(p.seed || 1); return c.map(() => { const x = f(), y = f(); return x < 1 / 24 ? (y < .5 ? 1 : 0) : null; }); }
  };

  // o = aberturas, c = fechamentos; opera de from até to (exclusivo)
  function run(o, c, sig, { from = 0, to = c.length, cash = 1000, fee = .001, slip = .0005 } = {}) {
    let money = cash, coins = 0, fees = 0, entry = 0; const equity = [], trades = [];
    for (let i = from; i < to; i++) {
      const want = i > from ? sig[i - 1] : null;
      if (want === 1 && !coins) {
        const px = o[i] * (1 + slip), f = money * fee;
        entry = money; coins = (money - f) / px; fees += f; money = 0;
        trades.push({ i, side: 'buy', price: px, fee: f });
      } else if (want === 0 && coins) {
        const px = o[i] * (1 - slip), gross = coins * px, f = gross * fee;
        money = gross - f; coins = 0; fees += f;
        trades.push({ i, side: 'sell', price: px, fee: f, pnl: money - entry });
      }
      equity.push(money + coins * c[i]);
    }
    let top = cash, dd = 0; for (const e of equity) { top = Math.max(top, e); dd = Math.max(dd, 1 - e / top); }
    const closed = trades.filter(t => t.side === 'sell');
    return { equity, trades, fees, dd, final: equity.at(-1), wins: closed.filter(t => t.pnl > 0).length, closed: closed.length };
  }
  const hold = (o, c, opt) => run(o, c, new Array(c.length).fill(1), opt);
  const cdi = (n, cash, year) => Array.from({ length: n }, (_, i) => cash * (1 + year) ** (i / 8760));

  // Escolhe a melhor configuração num pedaço do passado e testa no pedaço que ela nunca viu
  function honest(o, c, opt = {}) {
    const cut = Math.floor(c.length * .7), all = [];
    for (const fast of [5, 10, 20, 50]) for (const slow of [30, 60, 100, 200]) if (fast < slow) {
      const s = signals.media(c, { fast, slow });
      all.push({ fast, slow, train: run(o, c, s, { ...opt, from: 200, to: cut }).final, test: run(o, c, s, { ...opt, from: cut }).final });
    }
    all.sort((a, b) => b.train - a.train);
    return { cut, all, best: all[0], holdTrain: hold(o, c, { ...opt, from: 200, to: cut }).final, holdTest: hold(o, c, { ...opt, from: cut }).final };
  }
  const api = { sma, rsi, signals, run, hold, cdi, honest };
  if (typeof module !== 'undefined') module.exports = api; else root.Robo = api;
})(typeof self !== 'undefined' ? self : this);
