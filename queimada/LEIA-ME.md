# Queimada (protótipo)

Jogo 1 contra 1 com a câmera do celular. Fica em `public/queimada/` e abre em `/queimada/`.
Cada bola do round sai mais rápida que a anterior.
Precisa de HTTPS, câmera traseira e, para o desvio funcionar bem, giroscópio.

- `regras.js`: vidas, rounds, janela de agarrar e matemática da mira. Os números para ajustar estão no topo.
- `visao.js`, `detector.js`, `detector-worker.js`: câmera, giroscópio e detecção de pessoas (MediaPipe, roda no aparelho).
- `rede.js`: sala entre dois celulares e o robô do treino. Usa só o tempo real do projeto Supabase
  `licita-brasil`; não lê nem grava nada no banco. Para separar, troque a URL e a chave.
- `jogo.js`: telas, turnos e desenho.
- `bolas.js`: catálogo das bolas (efeito, trajeto, desenho) e a bola montada pelo jogador. Bola nova entra aqui.

Testes: `node --test queimada/regras.test.mjs`

## Limites conhecidos
- O detector não sabe quem é quem: se outra pessoa estiver na linha da bola, conta como acerto.
- Não há proteção contra trapaça: cada celular julga uma parte da jogada.
- No treino o robô sempre acerta; só dá para agarrar, não desviar.
