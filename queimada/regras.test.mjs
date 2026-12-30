import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/queimada/regras.js';
import * as B from '../public/queimada/bolas.js';

test('queimar tira vida da defesa e a bola troca de mão', () => {
  const s = R.aplicar(R.novaPartida(), 'queimou');
  assert.deepEqual([s.vidas, s.bola, s.seq], [[3, 2], 1, 2]);
});
test('agarrar tira vida de quem arremessou', () => {
  assert.deepEqual(R.aplicar(R.novaPartida(), 'agarrou').vidas, [2, 3]);
});
test('desviar e estourar o tempo só passam a bola', () => {
  for (const t of ['desviou', 'tempo']) {
    const s = R.aplicar(R.novaPartida(), t);
    assert.deepEqual([s.vidas, s.bola], [[3, 3], 1]);
  }
});
test('o round renova as vidas, a bola vai para quem perdeu e dois rounds encerram', () => {
  let s = R.novaPartida();
  const pontoDo0 = () => { s = R.aplicar(s, s.bola === 0 ? 'queimou' : 'agarrou'); };
  pontoDo0(); pontoDo0(); pontoDo0();
  assert.deepEqual([s.rounds, s.vidas, s.bola, s.fase], [[1, 0], [3, 3], 1, 'jogo']);
  pontoDo0(); pontoDo0(); pontoDo0();
  assert.deepEqual([s.fase, s.vencedor, s.rounds], ['fim', 0, [2, 0]]);
  assert.equal(R.aplicar(s, 'queimou'), s);
});
test('agarrar: na hora vale, cedo ou tarde não, e em cima é perfeita', () => {
  const r = (toques, t = 1000) => R.agarrar(toques, [1000], 90, t);
  assert.equal(r([910]).pegou, true); assert.equal(r([1090]).pegou, true);
  assert.deepEqual(r([909]), { fim: true, pegou: false }); assert.equal(r([1091]).pegou, false);
  assert.equal(r([1035]).perfeita, true); assert.equal(r([1036]).perfeita, false);
  assert.equal(r([], 1090).fim, false); assert.equal(r([], 1091).fim, true);
});
test('gêmeas pedem os dois toques', () => {
  const r = (toques, t) => R.agarrar(toques, [1000, 1300], 90, t);
  assert.deepEqual(r([1000], 1100), { fim: false, pegou: false });
  assert.equal(r([1000, 1310], 1310).pegou, true);
  assert.equal(r([1000, 1100], 1100).pegou, false);
  assert.equal(r([1000], 1391).fim, true);
});
test('agarrar perfeita deixa a próxima bola turbinada, só para quem agarrou', () => {
  let s = R.aplicar(R.novaPartida(), 'agarrou', true);
  assert.deepEqual([s.turbo, s.bola], [1, 1]);
  assert.equal(R.aplicar(s, 'desviou').turbo, null);
});
test('o round acelera, respeita o piso e volta ao começo no round seguinte', () => {
  const v = (id, ritmo, turbo) => R.tempoVoo(B.BOLAS[id], { carregada: true, ritmo, turbo });
  assert.ok(v('minha', 3) < v('minha', 0));
  for (const id in B.BOLAS) assert.ok(v(id, 50, true) >= R.VOO_MINIMO);
  let s = R.novaPartida();
  while (!s.rounds.some(Boolean)) s = R.aplicar(s, 'queimou');
  assert.equal(s.ritmo, 0);
});
test('toda bola chega inteira, visível e no centro do círculo', () => {
  for (const id in B.BOLAS) {
    const p = B.trajeto(id, 1);
    assert.ok(Math.abs(p.escala - 1) < 1e-9 && Math.abs(p.dx) < 1e-9 && p.alfa === 1, id);
    for (let f = 0; f <= 1; f += .01) assert.ok(B.trajeto(id, f).escala <= 1 + 1e-9, id);
  }
});
test('visual e mão recebidos de fora são limpos', () => {
  assert.deepEqual(B.limparVisual({ cor: 'url(x)', estampa: 'constructor', letras: '<b>9' }), { ...B.VISUAL_INICIAL, letras: 'B9' });
  assert.deepEqual(B.limparVisual(null), B.VISUAL_INICIAL);
  assert.equal(B.limparMao(['raio', 'raio', 'x', 'ima', 'chumbo', 'ioio']).length, 3);
  assert.equal(B.limparMao('nada').length, 3);
});
test('estado antigo não sobrescreve o novo', () => {
  assert.equal(R.deveAdotar({ seq: 3 }, { seq: 2 }, true), false);
  assert.equal(R.deveAdotar({ seq: 3 }, { seq: 4 }, false), true);
  assert.equal(R.deveAdotar({ seq: 3 }, { seq: 3 }, false), false);
  assert.equal(R.deveAdotar({ seq: 3 }, { seq: 3 }, true), true);
});
test('projetar desfaz raio em qualquer giro', () => {
  for (const g of [[0, 90, 0], [200, 80, 12], [359, 100, -20]]) {
    const m = R.matriz(...g), p = R.projetar(m, R.raio(m, 100, 900, 720, 1280), 720, 1280);
    assert.ok(Math.abs(p.x - 100) < 1e-6 && Math.abs(p.y - 900) < 1e-6);
  }
});
test('celular em pé olha para o horizonte', () => {
  const d = R.raio(R.matriz(0, 90, 0), 360, 640, 720, 1280);
  assert.ok(Math.abs(d[2]) < 1e-9 && Math.abs(d[1] - 1) < 1e-9);
});
test('girar para a esquerda leva a bola para a direita da tela', () => {
  const d = R.raio(R.matriz(0, 90, 0), 360, 640, 720, 1280);
  const p = R.projetar(R.matriz(10, 90, 0), d, 720, 1280);
  assert.ok(p.x > 450 && Math.abs(p.y - 640) < 1e-6);
});
test('quem ficou parado é atingido mesmo que o atacante mexa o celular', () => {
  const antes = R.matriz(0, 90, 0), depois = R.matriz(8, 88, 0);
  const d = R.raio(antes, 360, 640, 720, 1280), alvo = R.projetar(depois, d, 720, 1280);
  const caixa = { x: alvo.x - 60, y: alvo.y - 200, w: 120, h: 400 };
  assert.ok(R.dentro(R.projetar(depois, d, 720, 1280), caixa));
  assert.ok(!R.dentro(R.projetar(depois, d, 720, 1280), { ...caixa, x: caixa.x + 160 }));
});
