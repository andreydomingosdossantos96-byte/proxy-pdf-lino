// Baixa preços reais de BTC/USDT, hora a hora (dados públicos da Binance, sem conta nem senha).
// Uso: node baixar-precos.js [dias]
const { execFileSync } = require('child_process'), fs = require('fs'), H = 36e5;
const days = +process.argv[2] || 730, end = Math.floor(Date.now() / H) * H; let t = end - days * 24 * H; const rows = [];
while (t < end) {
  const u = `https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=1000&startTime=${t}&endTime=${end - 1}`;
  const k = JSON.parse(execFileSync('curl', ['-sSf', '--retry', '3', '-m', '30', u])); if (!k.length) break;
  for (const x of k) rows.push([x[0] / 1000, +x[1], +x[4]]);
  t = k.at(-1)[0] + H;
}
let gaps = 0; rows.forEach((r, i) => { if (i && r[0] - rows[i - 1][0] !== 3600) gaps++; if (!(r[1] > 0 && r[2] > 0)) throw Error('preço inválido'); });
fs.writeFileSync(__dirname + '/precos.csv', 'time,open,close\n' + rows.map(r => r.join()).join('\n') + '\n');
console.log(rows.length, 'horas;', gaps, 'buracos;', new Date(rows[0][0] * 1e3).toISOString(), 'até', new Date(rows.at(-1)[0] * 1e3).toISOString());
