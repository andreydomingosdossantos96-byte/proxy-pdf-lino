# É Golpe?

Site para celular: a pessoa cola uma mensagem, link ou print e recebe um veredito (golpe, suspeito ou sem sinais), os motivos e o que fazer. Tem um botão para avisar a família no WhatsApp.

Tudo roda no aparelho de quem usa. Nenhuma mensagem é enviada para servidor.

## Arquivos

- `index.html`: a página.
- `motor.js`: as regras de detecção (falso parente, taxa para liberar, pedido de código, falsa central, encomenda retida, tarefas pagas, investimento milagroso, links que imitam empresas e outras).
- `testes.js`: bateria de mensagens de golpe e legítimas. Rode com `node egolpe/testes.js`.
- `ocr/`: leitor de print (Tesseract.js 5 e o idioma português), servido pelo próprio site. O botão "Usar print" só aparece se essa pasta estiver publicada.
- `og.html` e `og.png`: imagem de prévia para quando o link for compartilhado.

## Publicar na Vercel (com leitura de print)

1. Crie um projeto novo na Vercel apontando para a pasta `egolpe` (Root Directory = `egolpe`, sem framework, sem build).
2. No `index.html`, troque `<!--OG_IMAGEM-->` por `<meta property="og:image" content="https://SEU-ENDERECO/og.png">`.
3. Deixe `<meta name="egolpe:url" content="">` vazio, ou coloque o endereço definitivo do site.

## Limites desta versão

- As regras foram testadas só com mensagens escritas por nós. A taxa de acerto em mensagens reais ainda não foi medida.
- Ainda não existe a base de números e chaves Pix denunciados.
- Não usa IA: golpes com texto novo podem passar sem alerta.
