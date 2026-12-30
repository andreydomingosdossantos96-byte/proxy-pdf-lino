# Queimada (protótipo)

Jogo 1 contra 1 com a câmera do celular. Fica em `public/queimada/` e abre em `/queimada/`.
Cada bola do round sai mais rápida que a anterior.
Precisa de HTTPS, câmera traseira e, para o desvio funcionar bem, giroscópio.
Modos: mesmo lugar (código de 4 letras), à distância (5 letras), torneio e Paredão.

- `regras.js`: vidas, rounds, janela de agarrar e matemática da mira. Os números para ajustar estão no topo.
- `visao.js`, `detector.js`, `detector-worker.js`: câmera, giroscópio e detecção de pessoas (MediaPipe, roda no aparelho).
- `rede.js`: sala entre dois celulares e o robô do treino. Usa só o tempo real do projeto Supabase
  `licita-brasil`; não lê nem grava nada no banco. Para separar, troque a URL e a chave.
- `som.js`: efeitos, batida e narrador (`lib/narrador.mp3`, voz gerada no ElevenLabs; os cortes de cada fala estão em `FALAS`).
- `clipe.js`: grava cada jogada, guarda a melhor e monta o cartão do placar. Nada é enviado sem a pessoa postar.
- `torneio.js`: tudo que é desenhado como boneco: os adversários do torneio, o Paredão e o amigo que joga de longe.
- `jogo.js`: telas, turnos e desenho.
- `bolas.js`: catálogo das bolas (efeito, trajeto, desenho) e a bola montada pelo jogador. Bola nova entra aqui.

Testes: `node --test queimada/regras.test.mjs`

## Limites conhecidos
- O detector não sabe quem é quem: se outra pessoa estiver na linha da bola, conta como acerto.
- Não há proteção contra trapaça: cada celular julga uma parte da jogada.
- No torneio, desviar é inclinar o celular; sem giroscópio só dá para agarrar.
- Pontos, patente e progresso ficam só no navegador de cada celular.
- Entre dois celulares, só o de quem criou a sala toca narrador e batida, para não dar eco.

## Ferramentas, curva e skins

- Ferramentas (`FERRAMENTAS` em `regras.js`): duas por partida, cada uma vale uma vez por round. Escudo, Luva e Olho vivo agem só no próprio celular; Câmera lenta e Fumaça são avisadas ao outro; Água gelada muda o placar e só vale com a bola na mão.
- Curva: arrastar o botão desloca o ponto de chegada 9 graus para o lado. Erra quem fica parado e pega quem foge para lá.
- Skins ficam em `bolas.js`; `PRECO` diz quantos pontos liberam cada uma. Nada é vendido e nada muda a força da bola.
- A fantasia é desenhada na cabeça da pessoa detectada, na câmera do adversário.

## Detecção

- `recorte` alterna entre o quadrado do meio (pessoa longe) e a imagem inteira (pessoa perto).
- A placa de vídeo só é medida na tela de fim de jogo de celular lento e vale na próxima abertura (`queimadaDetector` no navegador). Medir durante a partida deixava a mira cega por segundos.

## À distância, Paredão e fôlego

- À distância não usa o detector: cada celular desenha o outro como boneco. Quem joga decide se a mira acompanhou o boneco; quem recebe decide se se inclinou a tempo.
- Fôlego: contra boneco, dois desvios inclinando; agarrar, levar bolada ou acertar alguém recupera. Sem esse limite dava para escapar de tudo.
- Paredão: `novoParedao` e `aplicarParedao` em `regras.js`; a dificuldade por bola está em `paredao` em `torneio.js`. O recorde fica só no navegador.
- "Copiar relatório da partida" só copia para a área de transferência; nada é enviado.
