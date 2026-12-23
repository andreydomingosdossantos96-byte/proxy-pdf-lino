// Bateria de testes do motor. Rode com: node egolpe/testes.js
// As mensagens ficam em casos.json, que o app Android também usa nos testes dele.
const { analisar } = require('./motor.js');
const casos = require('./casos.json');

let falhas = 0;
function mostra(nome, r) {
  const top = r.motivos.slice(0, 2).map(m => m.texto.slice(0, 60)).join(' | ');
  return `${nome.padEnd(18)} ${r.nivel.padEnd(9)} ${String(r.pontos).padStart(3)}  ${top}`;
}
const grupos = [
  ['GOLPES (devem dar "golpe")', c => c.esperado === 'golpe'],
  ['LEGÍTIMOS (devem dar "ok")', c => c.esperado === 'ok'],
  ['CASOS ESPECIAIS', c => c.esperado !== 'golpe' && c.esperado !== 'ok'],
];
for (const [titulo, filtro] of grupos) {
  console.log(`--- ${titulo} ---`);
  for (const caso of casos.filter(filtro)) {
    const r = analisar(caso.texto);
    const ok = r.nivel === caso.esperado;
    if (!ok) falhas++;
    console.log((ok ? 'ok   ' : 'FALHA ') + mostra(caso.nome, r));
  }
}
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo');
process.exitCode = falhas ? 1 : 0;
