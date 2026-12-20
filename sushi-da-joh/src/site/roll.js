// Ilustração do uramaki do topo, desenhada em SVG (leve e nítida em qualquer tela).
// Cada grão de arroz e gergelim é um elemento, para as animações de montagem.

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n) => n.toFixed(1);

export function rollSVG({ grains = 520, seed = 7 } = {}) {
  const r = rng(seed);
  const C = 400;
  const tones = ['#FFFDF8', '#F7F2EA', '#EFE8DC', '#FBF6EE'];

  // arroz de fora (anel)
  let rice = '';
  for (let i = 0; i < grains; i++) {
    const a = r() * Math.PI * 2;
    const rad = 222 + Math.sqrt(r()) * 104;
    const x = C + Math.cos(a) * rad;
    const y = C + Math.sin(a) * rad;
    const rx = 9 + r() * 4;
    const ry = 4.6 + r() * 1.8;
    const rot = r() * 180;
    rice += `<ellipse class="grain" cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="${tones[(r() * tones.length) | 0]}" stroke="#B8A58A" stroke-opacity=".35" stroke-width=".9"/>`;
  }

  // gergelim por cima do arroz
  let sesame = '';
  for (let i = 0; i < Math.round(grains / 7); i++) {
    const a = r() * Math.PI * 2;
    const rad = 228 + r() * 96;
    const x = C + Math.cos(a) * rad;
    const y = C + Math.sin(a) * rad;
    const rot = r() * 180;
    const dark = r() > 0.45;
    sesame += `<ellipse class="seed" cx="${f(x)}" cy="${f(y)}" rx="4.2" ry="2.3" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="${dark ? '#2A221D' : '#E9D3A6'}"/>`;
  }

  // arroz de dentro (bem pouco, ao redor do recheio)
  let inner = '';
  for (let i = 0; i < Math.round(grains / 2.6); i++) {
    const a = r() * Math.PI * 2;
    const rad = 60 + Math.sqrt(r()) * 132;
    const x = C + Math.cos(a) * rad;
    const y = C + Math.sin(a) * rad;
    const rot = r() * 180;
    inner += `<ellipse class="grain-in" cx="${f(x)}" cy="${f(y)}" rx="${f(8 + r() * 3)}" ry="${f(4 + r() * 1.5)}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" fill="${tones[(r() * tones.length) | 0]}" stroke="#B8A58A" stroke-opacity=".3" stroke-width=".8"/>`;
  }

  return `
<svg class="roll" viewBox="0 0 800 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ilustração de um uramaki de salmão">
  <defs>
    <radialGradient id="rg-shadow" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="rg-rice" cx="42%" cy="38%" r="70%">
      <stop offset="0" stop-color="#F6F0E6"/><stop offset=".7" stop-color="#E4D9C7"/><stop offset="1" stop-color="#CBBBA3"/>
    </radialGradient>
    <linearGradient id="lg-salmon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF9A72"/><stop offset=".55" stop-color="#F7764D"/><stop offset="1" stop-color="#E2552F"/>
    </linearGradient>
    <linearGradient id="lg-avocado" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#C9DE8C"/><stop offset="1" stop-color="#86AE4E"/>
    </linearGradient>
    <linearGradient id="lg-stick" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#E0573F"/><stop offset=".5" stop-color="#B8392A"/><stop offset="1" stop-color="#7E2318"/>
    </linearGradient>
    <filter id="f-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>

  <ellipse class="roll-shadow" cx="420" cy="430" rx="360" ry="352" fill="url(#rg-shadow)" filter="url(#f-soft)"/>

  <g class="roll-body">
    <circle cx="400" cy="400" r="330" fill="url(#rg-rice)"/>
    <circle cx="400" cy="400" r="329" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
    <g class="roll-rice">${rice}</g>
    <g class="roll-seeds">${sesame}</g>
    <circle class="roll-nori" cx="400" cy="400" r="208" fill="none" stroke="#141B16" stroke-width="20"/>
    <circle cx="400" cy="400" r="198" fill="#E6DCCB"/>
    <g class="roll-inner">${inner}</g>

    <g class="roll-filling" transform="translate(400 392) scale(1.16) translate(-410 -392)">
      <g class="fill-salmon">
        <path d="M262 352 C 270 300, 360 284, 418 300 C 470 314, 486 360, 470 410 C 456 456, 392 486, 326 470 C 272 456, 252 404, 262 352 Z" fill="url(#lg-salmon)"/>
        <path d="M290 330 C 340 350, 380 352, 452 330" stroke="#FFE3D6" stroke-opacity=".75" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M276 388 C 330 404, 392 406, 466 384" stroke="#FFE3D6" stroke-opacity=".7" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path d="M300 438 C 346 452, 396 450, 446 432" stroke="#FFE3D6" stroke-opacity=".6" stroke-width="6" fill="none" stroke-linecap="round"/>
      </g>
      <g class="fill-cheese">
        <path d="M470 286 C 510 262, 560 282, 566 326 C 572 368, 536 392, 500 386 C 466 380, 444 350, 448 320 C 450 304, 458 294, 470 286 Z" fill="#FFF9F0"/>
        <path d="M478 300 C 500 290, 530 296, 544 312" stroke="#E9DFD0" stroke-width="5" fill="none" stroke-linecap="round"/>
      </g>
      <g class="fill-avocado">
        <path d="M478 420 C 520 404, 560 420, 556 462 C 552 508, 498 532, 462 512 C 436 498, 444 434, 478 420 Z" fill="url(#lg-avocado)"/>
        <path d="M486 424 C 524 410, 556 428, 552 462" stroke="#4E7A2C" stroke-width="7" fill="none" stroke-linecap="round"/>
      </g>
    </g>
  </g>

  <g class="roll-sticks">
    <g class="stick stick-a">
      <rect x="388" y="-200" width="24" height="560" rx="12" transform="rotate(36 400 80)" fill="url(#lg-stick)"/>
      <rect x="388" y="-200" width="24" height="120" rx="12" transform="rotate(36 400 80)" fill="#141B16"/>
    </g>
    <g class="stick stick-b">
      <rect x="452" y="-180" width="24" height="560" rx="12" transform="rotate(48 464 100)" fill="url(#lg-stick)"/>
      <rect x="452" y="-180" width="24" height="120" rx="12" transform="rotate(48 464 100)" fill="#141B16"/>
    </g>
  </g>
</svg>`;
}
