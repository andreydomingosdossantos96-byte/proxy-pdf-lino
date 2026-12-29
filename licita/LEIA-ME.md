# Tá Valendo

Licitações para a sua loja. Logos em `marca/`.

- App: `public/licita/` (endereço `/licita`). Painel dos pedidos: `/licita/painel`, com código.
- Banco: projeto `licita-brasil` no Supabase. As tabelas, funções e horários dos robôs estão nas migrações do projeto.
- Robôs (Edge Functions do Supabase): `sincronizar` (licitações, a cada minuto; cópia em `supabase/`) e `precos` (preços que venceram, a cada 2 minutos).
- Fonte: dados abertos do Portal Nacional de Contratações Públicas (PNCP).
