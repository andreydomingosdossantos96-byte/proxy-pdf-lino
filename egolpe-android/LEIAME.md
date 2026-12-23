# É Golpe? — app Android

Avisa na hora quando chega no WhatsApp, Telegram ou SMS uma mensagem com cara de golpe.

Como funciona:

- O app lê só o texto que já aparece na notificação. Ele não abre as conversas.
- O motor de detecção analisa esse texto no próprio celular. É o mesmo motor do site, traduzido para Kotlin.
- Se a mensagem parecer golpe, aparece um alerta no topo da tela.

O app **não tem permissão de internet**: o manifesto remove essa permissão de propósito. Qualquer pessoa pode conferir em Configurações > Apps > É Golpe? > Permissões.

## O que tem nesta versão (0.1.0)

- **Vigia de notificações**: WhatsApp, WhatsApp Business, Telegram, o app de SMS padrão do aparelho, Google Mensagens e Samsung Mensagens.
  - Junta até 5 mensagens seguidas da mesma pessoa, porque o golpe costuma vir em partes ("troquei de número", depois "me faz um pix").
  - Num grupo, não mistura o que pessoas diferentes disseram.
  - Não analisa de novo as mensagens que o WhatsApp repete a cada mensagem nova.
- **Alertas**: dois canais.
  - "Golpe provável": aparece no topo da tela, com som e vibração.
  - "Mensagem suspeita": aviso normal, que pode ser desligado em Ajustes.
- **Telas**: boas-vindas, autorizações, início (status, contadores do dia, últimos alertas), verificar (colar texto), resultado (medidor de risco, motivos, o que fazer, "Avisar a família", "Já paguei. E agora?") e ajustes.
- **Compartilhar para o app**: no WhatsApp, segure a mensagem, toque em Compartilhar e escolha "Ver se é golpe".
- **Privacidade**:
  - Mensagens normais não são guardadas, só contadas.
  - Só o texto das que viraram alerta fica no aparelho, para a pessoa ver o motivo depois.
  - Nada entra em backup na nuvem nem é copiado para outro aparelho.

Fica para depois: alerta durante ligações (precisa de uma base de números denunciados, que ainda não existe), aba Família e versão para iPhone (o iOS não deixa ler notificações de outros apps).

## Estrutura

- `motor/`: o motor de detecção em Kotlin puro.
  - O teste `MotorParidadeTest` compara cada resposta com a do `egolpe/motor.js`, em 73 mensagens, incluindo os textos e a ordem dos motivos.
  - O mesmo teste confere os casos de `egolpe/casos.json`.
- `app/`: o app (Jetpack Compose).
  - `vigia/`: o serviço que lê as notificações e as regras de extração, testadas em `ExtratorTest`.
  - `alerta/`: os alertas.
  - `dados/`: histórico e ajustes.
  - `ui/`: as telas, com as cores, fontes e ícones do Figma.
- `app/src/test/snapshots/images/`: imagem de cada tela, desenhada pelo Paparazzi sem precisar de celular. A prancha `telas-app.png` junta seis delas.

## Compilar e testar

Precisa do JDK 17 ou mais novo e do Android SDK (plataforma 37.1). O Android Studio já instala os dois.

```bash
./gradlew :motor:test :app:testDebugUnitTest   # testes do motor e do app
./gradlew :app:verifyPaparazziDebug             # confere se alguma tela mudou sem querer
./gradlew :app:recordPaparazziDebug             # grava as imagens das telas de novo
./gradlew :app:assembleDebug                    # APK de teste: app/build/outputs/apk/debug/app-debug.apk
```

Mudou o `egolpe/motor.js`? Rode `node egolpe/gerar-paridade.js`, faça a mesma mudança no `Motor.kt` e rode `./gradlew :motor:test`.

## Instalar no celular para testar

1. Passe o `app-debug.apk` para o celular e abra o arquivo. O Android pede para permitir "instalar apps desconhecidos" na origem (navegador ou gerenciador de arquivos).
2. Abra o app e ligue "Ler as notificações".
   - No Android 13 ou mais novo, com app instalado fora da Play Store, o Android pode bloquear essa opção com o aviso "configuração restrita".
   - Para liberar: Configurações > Apps > É Golpe? > ⋮ (canto de cima) > "Permitir configurações restritas". Depois volte ao app e ligue de novo.
   - O app mostra esse passo a passo na tela de autorizações.
3. Toque em "Ver como é um alerta" para ver um alerta de exemplo.
4. Para um teste de verdade, peça para alguém mandar no WhatsApp: "Oi, troquei de número, salva esse. Consegue me fazer um pix de 500?"

Em alguns aparelhos (Xiaomi, Motorola, Samsung com economia de bateria agressiva), o sistema pode parar o serviço de leitura de notificações. Se os alertas pararem, tire o É Golpe? da otimização de bateria.

## Antes de publicar na Play Store

- **Nome do pacote** (`com.egolpe.app`): dá para trocar até a primeira publicação. Depois, nunca mais.
- **Chave de assinatura**: o APK de teste usa a chave de depuração. Para a Play é preciso criar a sua e guardar bem.
- **Política da Play para acesso a notificações**: não encontrei uma regra específica que proíba ou exija formulário para leitores de notificação, mas também não confirmei que a Play aceita. Leia a política de "Uso de APIs com permissões sensíveis" antes de enviar e explique na ficha da loja por que o app precisa dessa permissão.
- **Exigências da Play**:
  - targetSdk 36: exigência desde 31/08/2026. O app já está nele.
  - Política de privacidade publicada num endereço.
  - Formulário de "Segurança dos dados". Responda "não coleta dados"; isso é verdade porque não há internet.

## Limites (leia antes de prometer qualquer coisa)

- **Não foi testado em celular de verdade.** Foi compilado, as telas foram desenhadas e a lógica de extração foi testada no computador. O comportamento real das notificações do WhatsApp em cada marca de celular ainda precisa ser conferido num aparelho.
- **O motor é por regras, não IA.** Pega os golpes comuns no Brasil. Golpe com texto novo pode passar, e mensagem normal pode ser marcada (mais raro).
- **A taxa de acerto não foi medida em mensagens reais.** Os casos de teste foram escritos por nós.
- **Só vê o que a notificação mostra.**
  - Se a pessoa estiver com a conversa aberta, o WhatsApp não cria notificação, e o app não vê a mensagem.
  - Se a pessoa esconder o conteúdo das notificações, o app também não vê.
- **Imagens e áudios não são analisados.** Só texto.

## Licenças

- Fontes Bricolage Grotesque e Figtree: SIL Open Font License 1.1. Os textos estão em `licencas/`.
- Desenhos dos ícones: baseados no Lucide (licença ISC).
