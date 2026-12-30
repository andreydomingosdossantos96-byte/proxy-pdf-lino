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
  const pontoDo0 = () => { s = R.aplicar(s, s.bola === 0 ? 'queimou' : 'agarrou', {}, 0.99); };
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
  let s = R.aplicar(R.novaPartida(), 'agarrou', { perfeita: true });
  assert.deepEqual([s.turbo, s.bola], [1, 1]);
  assert.equal(R.aplicar(s, 'desviou').turbo, null);
});
test('o round acelera, respeita o piso e volta ao começo no round seguinte', () => {
  const v = (id, ritmo, turbo) => R.tempoVoo(B.BOLAS[id], { carregada: true, ritmo, turbo });
  assert.ok(v('minha', 3) < v('minha', 0));
  for (const id in B.BOLAS) assert.ok(v(id, 50, true) >= R.VOO_MINIMO);
  let s = R.novaPartida();
  while (!s.rounds.some(Boolean)) s = R.aplicar(s, 'queimou', {}, 0.99);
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
test('suprema tira duas vidas de quem errar, sem passar de zero', () => {
  assert.deepEqual(R.aplicar(R.novaPartida(), 'queimou', { suprema: true }).vidas, [3, 1]);
  assert.deepEqual(R.aplicar(R.novaPartida(), 'agarrou', { suprema: true }).vidas, [1, 3]);
  const s = { ...R.novaPartida(), vidas: [3, 1], rounds: [1, 0] };
  assert.deepEqual([R.aplicar(s, 'queimou', { suprema: true }).vidas, R.aplicar(s, 'queimou', { suprema: true }).fase], [[3, 0], 'fim']);
});
test('a roleta nunca repete a regra nem sai do catálogo', () => {
  for (const m in R.MODOS) for (const x of [0, .3, .6, .999, 1]) {
    const n = R.sortearModo(m, x); assert.ok(n in R.MODOS && n !== m && n !== 'normal');
  }
});
test('as regras da roleta valem no round seguinte', () => {
  const fimDoRound = sorte => R.aplicar({ ...R.novaPartida(), vidas: [3, 1] }, 'queimou', {}, sorte);
  assert.deepEqual([fimDoRound(0).modo, fimDoRound(0).vidas], ['subita', [1, 1]]);
  assert.deepEqual([fimDoRound(.3).modo, fimDoRound(.3).ritmo], ['correria', 4]);
});
test('jogada mais difícil dá mais moral e o modo dobro dobra', () => {
  const g = (u, eu = 1, m) => R.ganhoMoral({ ataque: 0, ...u }, eu, m);
  assert.ok(g({ tipo: 'agarrou', perfeita: true }) > g({ tipo: 'agarrou' }));
  assert.ok(g({ tipo: 'desviou', raspou: true }) > g({ tipo: 'desviou' }));
  assert.equal(g({ tipo: 'desviou' }, 0), 0);
  assert.equal(g({ tipo: 'agarrou' }, 1, 'dobro'), 2 * g({ tipo: 'agarrou' }));
});
test('no torneio o adversário fica parado no mundo quando o celular gira', async () => {
  const T = await import('../public/queimada/torneio.js');
  T.posicionar();
  const x = a => T.caixa(T.ADVERSARIOS[0], R.matriz(a, 90, 0), true, 720, 1280, 0).x;
  const inicio = x(0);
  assert.ok(x(20) > inicio + 250); assert.ok(x(-20) < inicio - 250);
  assert.equal(x(0), inicio);
});
test('inclinar o celular para o lado é medido em graus', () => {
  assert.ok(Math.abs(R.inclinacao(R.matriz(10, 90, 0))) < 1e-9);
  assert.ok(Math.abs(Math.abs(R.inclinacao(R.matriz(-90, 60, -90))) - 30) < 1e-6);
});
test('patente sobe com os pontos', () => {
  assert.deepEqual([0, 99, 100, 1500, 9999].map(R.patente), [0, 0, 1, 4, 4]);
});
test('nenhuma bola gera posição inválida, nem depois de chegar', () => {
  for (const id in B.BOLAS) for (let f = 0; f <= 1.3; f += .01) assert.ok(Object.values(B.trajeto(id, f)).every(Number.isFinite), `${id} em ${f}`);
});
test('bumerangue só volta quando o outro desvia', () => {
  assert.equal(R.aplicar(R.novaPartida(), 'desviou', { volta: true }).bola, 0);
  assert.equal(R.aplicar(R.novaPartida(), 'queimou', { volta: true }).bola, 1);
  assert.equal(R.aplicar(R.novaPartida(), 'agarrou', { volta: true }).bola, 1);
});
test('escudo não tira vida e passa a bola', () => {
  const s = R.aplicar(R.novaPartida(), 'bloqueou');
  assert.deepEqual([s.vidas, s.bola], [[3, 3], 1]);
});
test('água cura só quem está com a bola, até o máximo da regra do round', () => {
  const s = { ...R.novaPartida(), vidas: [1, 1] };
  assert.deepEqual([R.curar(s, 0).vidas, R.curar(s, 0).bola, R.curar(s, 0).seq], [[2, 1], 0, 2]);
  assert.equal(R.curar(s, 1), s);
  assert.equal(R.curar(R.novaPartida(), 0).seq, 1);
  assert.equal(R.curar({ ...s, modo: 'subita' }, 0).seq, 1);
});
test('curva erra quem fica parado e pega quem foge para o lado dela', () => {
  const m = R.matriz(0, 90, 0), w = 720, h = 1280, corpo = x => ({ x: x - 60, y: 300, w: 120, h: 700 });
  const p = R.projetar(m, R.raio(m, w / 2 + R.desvioCurva(1, w, h), h / 2, w, h), w, h);
  assert.ok(!R.dentro(p, corpo(360))); assert.ok(R.dentro(p, corpo(500))); assert.ok(!R.dentro(p, corpo(220)));
  // tombo negativo = para a direita
  assert.equal(R.desviouInclinando(0, 1, 16).noAlvo, false);
  assert.equal(R.desviouInclinando(-25, 1, 16).noAlvo, true);
  assert.equal(R.desviouInclinando(25, 1, 16).noAlvo, false);
  assert.deepEqual(R.desviouInclinando(18, 0, 16), { noAlvo: false, raspou: true });
});
test('toda skin com preço existe e a mochila recebida é limpa', () => {
  const todas = { ...B.ESTAMPAS, ...B.RASTROS, ...B.FANTASIAS, ...B.TEMAS };
  for (const id in B.PRECO) assert.ok(id in todas, id);
  assert.deepEqual(R.limparMochila(['x', 'luva', 'luva']), ['escudo', 'fumaca']);
  assert.deepEqual(R.limparMochila(['luva', 'olho', 'agua']), ['luva', 'olho']);
});
test('detecção aproxima de longe, abre de perto e alterna sem ninguém', () => {
  const r = R.recorte(false, 720, 1280), c = (y, h) => [{ x: .4, y, w: .2, h }];
  assert.deepEqual(r, { x: 0, y: 280, w: 720, h: 720 });
  const p = R.paraInteira({ x: 0, y: 0, w: 1, h: 1 }, r, 720, 1280);
  assert.deepEqual([p.x, p.y, p.w, p.h], [0, 280 / 1280, 1, 720 / 1280]);
  assert.equal(R.proximoPerto(false, []), true); assert.equal(R.proximoPerto(true, []), false);
  assert.equal(R.proximoPerto(false, c(.2, .5)), false); assert.equal(R.proximoPerto(false, c(0, 1)), true);
  assert.equal(R.proximoPerto(true, c(.2, .8)), true); assert.equal(R.proximoPerto(true, c(.4, .2)), false);
});
test('fôlego: sem ele inclinar não salva', () => {
  assert.equal(R.desviouInclinando(30, 0, R.precisaInclinar(2, 'minha')).noAlvo, false);
  assert.equal(R.desviouInclinando(80, 0, R.precisaInclinar(0, 'minha')).noAlvo, true);
  assert.equal(R.desviouInclinando(20, 0, R.precisaInclinar(1, 'ima')).noAlvo, true);
});
test('paredão: bola sempre volta, combo multiplica, bolada zera o combo e acaba em zero vidas', () => {
  let s = R.novoParedao();
  for (let i = 0; i < 6; i++) s = R.aplicarParedao(s, 'desviou');
  assert.deepEqual([s.pontos, s.combo, s.bola, s.fase], [5 + 2, 6, 1, 'jogo']);
  s = R.aplicarParedao(s, 'agarrou', { perfeita: true }); assert.equal(s.pontos, 17);
  s = R.aplicarParedao(s, 'queimou'); assert.deepEqual([s.vidas[0], s.combo, s.pontos], [2, 0, 17]);
  s = R.curar(s, 0); assert.equal(s.vidas[0], 3);
  s = R.aplicarParedao(R.aplicarParedao(s, 'queimou', { suprema: true }), 'queimou');
  assert.deepEqual([s.fase, s.vencedor], ['fim', 1]);
  assert.equal(R.aplicarParedao(s, 'agarrou'), s);
});
test('código da sala diz se é à distância', () => {
  assert.ok(R.codigoValido('abcd') && R.codigoValido('ABCDE') && !R.codigoValido('abc') && !R.codigoValido('abcdef') && !R.codigoValido(null));
  assert.deepEqual([R.codigoLonge('ABCD'), R.codigoLonge('ABCDE')], [false, true]);
});
