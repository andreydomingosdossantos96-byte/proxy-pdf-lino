// Configuração do site.
// As chaves do Supabase vêm das variáveis de ambiente (arquivo .env ou painel da Vercel):
//   VITE_SUPABASE_URL=https://xxxx.supabase.co
//   VITE_SUPABASE_ANON_KEY=chave pública (anon ou publishable)
// Sem elas o site roda em "modo demonstração": tudo funciona, mas o que a dona
// muda no painel fica salvo só no navegador dela.

export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
export const IS_DEMO = !(SUPABASE_URL && SUPABASE_KEY);
// Faixa "versão de teste" + pedidos marcados [TESTE]. Fica ligado sem Supabase ou com
// VITE_TEST_MODE=1 (banco ligado, mas a dona ainda está trocando preços e fotos).
export const TEST_MODE = IS_DEMO || import.meta.env.VITE_TEST_MODE === '1';
export const BUCKET = 'cardapio';
export const TIMEZONE = 'America/Porto_Velho'; // horário de Rondônia
