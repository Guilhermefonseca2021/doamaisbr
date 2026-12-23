-- Chave Pix fixa por campanha (opcional), exibida na página da campanha.
alter table public.campaigns
  add column if not exists pix_key text;
