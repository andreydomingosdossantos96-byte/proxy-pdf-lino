// Gera public/img/og.jpg (imagem que aparece ao compartilhar o link). Uso: node scripts/gerar-og.mjs (precisa do Playwright).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { rollSVG } = await import('../src/site/roll.js');
const root = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const logo = readFileSync(`${root}/src/assets/logo.svg`, 'utf8');
const b64 = (p) => readFileSync(p).toString('base64');
const fontSerif = b64(`${root}/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2`);
const fontSerifI = b64(`${root}/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2`);
const fontSans = b64(`${root}/node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2`);
const html = `<!doctype html><html><head><style>
@font-face{font-family:IS;src:url(data:font/woff2;base64,${fontSerif})}
@font-face{font-family:IS;font-style:italic;src:url(data:font/woff2;base64,${fontSerifI})}
@font-face{font-family:IT;src:url(data:font/woff2;base64,${fontSans});font-weight:100 900}
body{margin:0;width:1200px;height:630px;background:#0E0C0B;color:#F3ECE2;font-family:IT;overflow:hidden;position:relative}
.roll{position:absolute;right:-150px;top:50%;width:720px;height:720px;transform:translateY(-50%) rotate(-14deg)}
.roll svg{width:100%;height:100%;overflow:visible}
.logo{position:absolute;left:70px;top:44px;width:150px;color:#F3ECE2}
h1{position:absolute;left:66px;top:200px;margin:0;font-family:IS;font-weight:400;font-size:104px;line-height:.9;letter-spacing:-3px}
h1 em{color:#FF9474}
p{position:absolute;left:72px;bottom:52px;margin:0;font-size:22px;font-weight:600;letter-spacing:4px;text-transform:uppercase;color:rgba(243,236,226,.7)}
p b{color:#DB5143}
</style></head><body>
<div class="roll">${rollSVG({ grains: 520 })}</div>
<div class="logo">${logo}</div>
<h1>Sushi feito<br><em>à mão,</em> entregue<br>na sua porta.</h1>
<p>Delivery <b>·</b> Vista Alegre do Abunã <b>·</b> RO</p>
</body></html>`;
const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 1200, height: 630 } });
await pg.setContent(html);
await pg.waitForTimeout(400);
await pg.screenshot({ path: `${root}/public/img/og.jpg`, type: 'jpeg', quality: 88 });
await b.close();
console.log('og ok');
