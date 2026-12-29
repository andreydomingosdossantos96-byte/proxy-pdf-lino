const t = require('node:test'), a = require('node:assert'), R = require('./engine.js');
const near = (x, y) => a.ok(Math.abs(x - y) < 1e-6, `${x} != ${y}`);
t('conta de uma compra e venda bate na mão', () => {
  const r = R.run([100, 100, 110, 200], [100, 105, 110, 200], [1, 0, 0, 0], { cash: 1000, fee: .001, slip: 0 });
  near(r.final, 1000 * .999 * 1.1 * .999); a.equal(r.trades.length, 2); a.equal(r.wins, 1);
});
t('preço parado: só perde as taxas', () => {
  const n = 41, p = Array(n).fill(100), s = p.map((_, i) => i % 2 ? 0 : 1);
  const r = R.run(p, p, s, { fee: .001, slip: 0 }); a.equal(r.trades.length, 40); near(r.final, 1000 * .999 ** 40);
});
t('não enxerga o futuro: mudar o futuro não muda o passado', () => {
  const f = Array.from({ length: 600 }, (_, i) => 100 + 10 * Math.sin(i / 9) + i % 7), g = f.map((x, i) => i < 400 ? x : x * 3);
  for (const k of ['media', 'rsi', 'moeda']) { const p = { fast: 5, slow: 30, seed: 3 };
    a.deepEqual(R.run(f, f, R.signals[k](f, p)).equity.slice(0, 400), R.run(g, g, R.signals[k](g, p)).equity.slice(0, 400)); }
});
t('CDI rende a taxa do ano em 8760 horas', () => near(R.cdi(8761, 1000, .15).at(-1), 1150));
