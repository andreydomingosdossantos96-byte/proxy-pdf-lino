# Sushi da Joh · site + painel da dona

Site de delivery com cardápio, carrinho que envia o pedido pronto no WhatsApp e um painel (`/admin`) onde só a dona entra para trocar pratos, fotos, preços, horário e avisos.

- **Site:** `index.html` + `src/site/` (animações com GSAP + Lenis)
- **Painel:** `admin.html` + `src/admin/`
- **Banco e fotos:** Supabase (plano grátis), arquivos em `supabase/`
- **Design no Figma:** https://www.figma.com/design/mr7vaiRNqhWcEilkMzeyqV

Sem o Supabase configurado o site roda em **modo demonstração**: tudo funciona, mas o que se muda no painel fica salvo só naquele navegador. Serve para testar; para publicar, siga os passos abaixo.

## Situação atual (já está tudo configurado)

- **Site no ar:** https://sushi-da-joh.vercel.app (projeto `sushi-da-joh` na Vercel, publicado pela linha de comando, sem ligação com o GitHub).
- **Banco:** projeto `sushi-da-joh` no Supabase (região São Paulo), com o `schema.sql` e o `seed.sql` já aplicados e um login de administrador criado.
- **Modo teste ligado** (variável `VITE_TEST_MODE=1` na Vercel): faixa vermelha "Versão de teste" no site, pedidos chegam com "[TESTE]" e o Google não indexa. O painel já salva de verdade.
- **Para tirar do modo teste** (depois de trocar preços e fotos): na Vercel, *Settings → Environment Variables*, apague `VITE_TEST_MODE` e faça **Redeploy** do último deploy.

Os passos 2 e 3 abaixo ficam como referência, caso precise refazer em outra conta.

---

## 1. Testar no computador

```bash
cd sushi-da-joh
npm install
npm run dev
```

Abra http://localhost:5173 (site) e http://localhost:5173/admin (painel, sem senha no modo demonstração).

## 2. Criar o banco (Supabase, grátis), uns 15 minutos

1. Crie uma conta em https://supabase.com e um projeto novo (região: São Paulo).
2. Vá em **SQL Editor → New query**, cole todo o conteúdo de `supabase/schema.sql` e clique **Run**.
3. (Opcional) Rode também `supabase/seed.sql` para começar com o cardápio de exemplo. **Os preços dele são provisórios**: a dona precisa trocar todos pelo painel.
4. **Crie o login da dona:** em **Authentication → Users → Add user → Create new user**, coloque o e-mail e uma senha forte dela e marque *Auto Confirm User*.
5. **Libere esse usuário como administradora:** volte ao SQL Editor e rode (trocando o e-mail):
   ```sql
   insert into public.admins (user_id)
     select id from auth.users where email = 'EMAIL-DA-DONA@exemplo.com'
     on conflict do nothing;
   ```
6. **Feche o cadastro público:** em **Authentication → Sign In / Providers**, desligue *Allow new users to sign up*. Mesmo que alguém crie conta, não consegue editar nada (só quem está na tabela `admins`), mas assim fica fechado de vez.
7. Pegue as chaves em **Project Settings → API Keys**: a **Project URL** e a chave **publishable** (ou a *anon* antiga). Nunca use a chave *secret/service_role* no site.

## 3. Publicar na Vercel

1. Em https://vercel.com → **Add New → Project** → importe este repositório.
2. Em **Root Directory** escolha `sushi-da-joh` (o resto a Vercel detecta sozinha: Vite, `npm run build`, pasta `dist`).
3. Em **Environment Variables** adicione:
   - `VITE_SUPABASE_URL` = a Project URL
   - `VITE_SUPABASE_ANON_KEY` = a chave publishable/anon
4. **Deploy.** Depois, se quiser, ligue um domínio próprio em *Settings → Domains*.

> Mudou alguma variável? Faça um novo deploy (as chaves entram no site na hora do build).

> **Modo teste:** sem as chaves, ou com a variável `VITE_TEST_MODE=1`, aparece a faixa vermelha "Versão de teste · preços de exemplo", todo pedido chega no WhatsApp com "[TESTE]" na frente e o Google é avisado para não indexar. Com as duas chaves e sem `VITE_TEST_MODE`, tudo isso some no próximo deploy.

## 4. Como a dona usa o painel

Entre em `seusite.com/admin` pelo celular (dá para "Adicionar à Tela de Início" no iPhone):

- **Cardápio:** "Novo prato" → foto (tira na hora ou escolhe da galeria; o painel reduz o tamanho sozinho), nome, preço, peças, descrição, etiquetas.
  - **Disponível:** desligue quando acabar no dia, aparece "Esgotado hoje" no site.
  - **Destaque:** entra na faixa "Os mais pedidos".
  - **Sob encomenda:** sem carrinho; o botão abre o WhatsApp pedindo orçamento. Deixe o preço vazio para mostrar "Sob orçamento".
  - Setas ↑↓ mudam a ordem dentro da categoria.
- **Categorias:** criar, renomear, reordenar, excluir.
- **Ajustes:** WhatsApp que recebe os pedidos, horário (o site mostra "Aberto agora / Fechado" sozinho, no fuso de Rondônia), botão "Fechado hoje" para folgas, área e taxa de entrega, pagamento, aviso das encomendas. No fim da página: **Trocar senha**.

Tudo que ela salva aparece no site na próxima vez que a página for aberta.

## 5. Antes de divulgar o link (checklist)

- [ ] Trocar **todos os preços** de exemplo pelos reais.
- [ ] Subir **fotos boas** de cada prato. As fotos atuais foram recortadas de prints do Instagram e ficam um pouco borradas em telas grandes.
- [ ] Conferir horário, dias de funcionamento, formas de pagamento e área de entrega.
- [ ] Fazer um pedido de teste pelo celular e ver a mensagem chegando no WhatsApp da loja.
- [ ] Testar o login do painel no celular da dona.

## Bom saber

- **Supabase grátis pausa projeto parado:** projetos com pouca atividade por 7 dias são pausados. Visitas ao site provavelmente contam como atividade, mas isso não está confirmado. Se pausar, quem já visitou vê a última versão salva no aparelho e quem chega pela primeira vez vê "Cardápio em atualização"; é só entrar no painel do Supabase e clicar em *Restore*.
- **Esqueceu a senha do painel?** O e-mail de recuperação do Supabase grátis só chega para membros da organização, então o jeito garantido é pelo **SQL Editor** do Supabase (troque e-mail e senha):
  ```sql
  update auth.users set encrypted_password = extensions.crypt('NOVA-SENHA-AQUI', extensions.gen_salt('bf'))
   where email = 'EMAIL-DO-LOGIN';
  ```
- **Dar acesso a mais alguém (ex.: a Joh com o e-mail dela):** crie o usuário em *Authentication → Users → Add user* (marque *Auto Confirm User*) e rode o `insert into public.admins ...` do passo 2.5.
- **Limite de fotos:** cada foto chega já reduzida (~150 KB). O plano grátis comporta milhares.
- **Segurança:** a chave que vai no site é pública por natureza; quem protege os dados são as regras (RLS) do `schema.sql`: qualquer um lê o cardápio, só administradores escrevem.
- **Mensagem do WhatsApp:** vai sem emojis de propósito, porque alguns aparelhos mostram "?" no lugar deles quando chegam por link.
- `node scripts/gerar-seed-sql.mjs` regenera o `seed.sql` a partir de `src/data/seed.js`; `node scripts/gerar-og.mjs` regenera a imagem de compartilhamento.
