-- Origem dos leads do site (estratégia founder-led: saber se o lead veio do Instagram, do Google, etc.).
-- Colunas = o que trouxe a pessoa na visita em que preencheu o formulário (UTM do link, página de campanha
-- como /danilo, ou o site que a mandou). first_touch = a primeira visita, quando a pessoa autorizou cookies de análise.
alter table public.leads
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text,
  add column if not exists utm_content text,
  add column if not exists utm_term text,
  add column if not exists referrer text,
  add column if not exists landing_page text,
  add column if not exists first_touch jsonb;

create index if not exists leads_utm_source_idx on public.leads (utm_source, created_at desc);
