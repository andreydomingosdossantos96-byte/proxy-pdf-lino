-- Cardápio de EXEMPLO (preços provisórios). Rode depois do schema.sql, uma vez só.
-- Depois é só editar tudo pelo painel /admin.

begin;

insert into public.categories (id, name, position) values
  ('458fc2df-28bb-44f8-b694-2aa3249a2e8b', 'Combos', 0),
  ('64a717d5-a966-4995-88be-f37b112e5e5d', 'Barcas', 1),
  ('14ef9d15-1670-419b-83ec-190dfc035ab2', 'Hot Rolls', 2),
  ('4a9aea76-bbc4-4e94-bffb-a056ce7d8ff8', 'Uramaki & Joe', 3),
  ('582f56d0-36aa-4e8e-b022-31f5c0fdd32f', 'Sashimi & Niguiri', 4),
  ('ecee2faf-7fee-4825-9483-6b05fa7ea240', 'Temaki', 5),
  ('599ecc8e-a139-4ede-91ac-a50fa592ffd1', 'Sob encomenda', 6);

insert into public.items (category_id, name, description, price, price_note, pieces, image_url, badges, available, featured, made_to_order, position) values
  ('458fc2df-28bb-44f8-b694-2aa3249a2e8b', 'Combo Joh', 'Hot philadelphia, uramaki, niguiri e sashimi de salmão. O jeito mais fácil de provar um pouco de tudo.', 59.9, '', 20, '/img/cardapio/hot-e-sashimi.webp', array['Mais pedido']::text[], true, true, false, 0),
  ('458fc2df-28bb-44f8-b694-2aa3249a2e8b', 'Combo Casal', 'Quarenta peças sortidas para dividir (ou não). Hots, uramakis, joes e sashimi.', 109.9, '', 40, '', array[]::text[], true, false, false, 1),
  ('458fc2df-28bb-44f8-b694-2aa3249a2e8b', 'Combo Família', 'Para a mesa cheia: sessenta peças variadas, montadas na hora.', 159.9, '', 60, '', array[]::text[], true, false, false, 2),
  ('64a717d5-a966-4995-88be-f37b112e5e5d', 'Barca Salmão', 'Barca de madeira com rosa de salmão, uramakis, hots e joes. Chega pronta para a foto.', 179.9, '', 50, '/img/cardapio/barca-salmao.webp', array['Mais pedido']::text[], true, true, false, 3),
  ('64a717d5-a966-4995-88be-f37b112e5e5d', 'Barca Especial da Joh', 'A nossa barca mais caprichada: rosas de salmão, hots com tarê, decoração com flores e muito mais.', 259.9, '', 80, '/img/cardapio/barca-especial.webp', array['Para festas']::text[], true, true, false, 4),
  ('14ef9d15-1670-419b-83ec-190dfc035ab2', 'Hot Philadelphia', 'Salmão e cream cheese, empanado e frito na hora, com molho tarê.', 29.9, '', 10, '', array[]::text[], true, false, false, 5),
  ('14ef9d15-1670-419b-83ec-190dfc035ab2', 'Hot Camarão', 'Camarão, cream cheese e cebolinha, crocante por fora.', 34.9, '', 10, '', array[]::text[], true, false, false, 6),
  ('14ef9d15-1670-419b-83ec-190dfc035ab2', 'Hot Banana com Canela', 'A sobremesa da casa: banana, canela e leite condensado.', 24.9, '', 8, '', array['Doce']::text[], true, false, false, 7),
  ('4a9aea76-bbc4-4e94-bffb-a056ce7d8ff8', 'Uramaki Philadelphia', 'Salmão, cream cheese e gergelim por fora.', 27.9, '', 8, '', array[]::text[], true, false, false, 8),
  ('4a9aea76-bbc4-4e94-bffb-a056ce7d8ff8', 'Uramaki Skin', 'Pele de salmão crocante, cream cheese e cebolinha.', 24.9, '', 8, '', array[]::text[], true, false, false, 9),
  ('4a9aea76-bbc4-4e94-bffb-a056ce7d8ff8', 'Joe de Salmão com Maracujá', 'Salmão enrolado com arroz, cream cheese e calda de maracujá.', 26.9, '', 4, '', array['Novo']::text[], true, false, false, 10),
  ('582f56d0-36aa-4e8e-b022-31f5c0fdd32f', 'Sashimi de Salmão', 'Fatias de salmão cortadas na hora.', 39.9, '', 10, '', array[]::text[], true, false, false, 11),
  ('582f56d0-36aa-4e8e-b022-31f5c0fdd32f', 'Niguiri de Salmão', 'Bolinho de arroz com uma fatia generosa de salmão.', 21.9, '', 4, '', array[]::text[], true, false, false, 12),
  ('ecee2faf-7fee-4825-9483-6b05fa7ea240', 'Temaki Salmão', 'Cone de alga com arroz, salmão em cubos e cream cheese.', 29.9, '', 1, '', array[]::text[], true, false, false, 13),
  ('ecee2faf-7fee-4825-9483-6b05fa7ea240', 'Temaki Hot', 'O temaki de salmão, empanado e frito, com tarê.', 32.9, '', 1, '', array[]::text[], true, false, false, 14),
  ('599ecc8e-a139-4ede-91ac-a50fa592ffd1', 'Box Love', 'Caixa 21×21 cm recheada de sushis, com decoração romântica de flores. Você escolhe as peças.', null, 'Sob orçamento', null, '/img/cardapio/box-love.webp', array['Presente']::text[], true, true, true, 15),
  ('599ecc8e-a139-4ede-91ac-a50fa592ffd1', 'Buquê de Sushi', 'No lugar das flores, um buquê de sushi. Para quem prefere comer o presente.', null, 'Sob orçamento', null, '/img/cardapio/buque-de-sushi.webp', array['Presente']::text[], true, true, true, 16),
  ('599ecc8e-a139-4ede-91ac-a50fa592ffd1', 'Bolo de Sushi', 'O bolo de aniversário que todo mundo quer fotografar. Tamanho e recheio a combinar.', null, 'Sob orçamento', null, '', array['Aniversário']::text[], true, false, true, 17);

update public.settings set data = '{"whatsapp":"5569999222717","instagram":"sushi_da_joh","city":"Vista Alegre do Abunã · RO","schedule":{"days":[2,3,4,5,6,0],"open":"18:00","close":"23:00"},"status":"auto","delivery_area":"Entregamos em Vista Alegre do Abunã. Fora da cidade, chama no WhatsApp que a gente vê.","delivery_fee":"A taxa de entrega é combinada pelo WhatsApp, conforme o bairro.","payment":"Pix, cartão (na entrega) e dinheiro.","min_order":"","notice":"Box Love, Buquê e Bolo de Sushi são sob encomenda: peça com pelo menos 1 dia de antecedência."}'::jsonb where id = 1;

commit;
