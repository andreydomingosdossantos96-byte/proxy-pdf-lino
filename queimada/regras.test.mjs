import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/queimada/regras.js';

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
test('a janela de agarrar vale nos dois sentidos e ganha do acerto', () => {
  const r = (toque, noAlvo = true) => R.resolver({ toque, chegada: 1000, noAlvo });
  assert.equal(r(850), 'agarrou'); assert.equal(r(1150), 'agarrou');
  assert.equal(r(849), 'queimou'); assert.equal(r(1151), 'queimou');
  assert.equal(r(null, false), 'desviou'); assert.equal(r(1000, false), 'agarrou');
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
