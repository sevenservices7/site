// Origem dos leads: de onde a pessoa veio (UTM, página de campanha ou site que a mandou para cá).
//
// - "touch" (sessionStorage): o que trouxe a pessoa nesta visita. Vai junto com o formulário.
// - "first touch" (localStorage, 90 dias): a primeira vez que a pessoa chegou. Só é guardado
//   com autorização de "Análise" no aviso de cookies.
//
// Páginas de campanha (ex.: /danilo, link da bio do Instagram) marcam a origem por defeito com
// data-attr-defaults; os UTMs do link, quando existem, têm prioridade.

export interface Touch {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  referrer?: string;
  landing_page?: string;
  ts?: string;
}

const TOUCH = 'seven_touch';
const FIRST = 'seven_first_touch';
const FIRST_TTL = 90 * 864e5;
const UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

const clip = (v: string | null | undefined, max = 120) => (v || '').trim().slice(0, max) || undefined;

function read<T>(store: Storage, key: string): T | null {
  try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; }
}
function write(store: Storage, key: string, v: unknown) {
  try { store.setItem(key, JSON.stringify(v)); } catch { /* modo privado: segue sem guardar */ }
}
function analyticsAllowed(): boolean {
  const c = read<{ v: number; analytics: boolean }>(localStorage, 'seven_consent');
  return !!c && c.v === 1 && c.analytics === true;
}

/** Site externo que mandou a pessoa (só o domínio, ex.: "l.instagram.com"). */
function externalReferrer(): string | undefined {
  try {
    if (!document.referrer) return undefined;
    const host = new URL(document.referrer).hostname;
    return host && host !== location.hostname ? clip(host) : undefined;
  } catch { return undefined; }
}

/** Corre em todas as páginas: regista a origem quando a visita traz UTM, vem de outro site ou cai numa página de campanha. */
export function captureTouch(): void {
  const qs = new URLSearchParams(location.search);
  const fromUrl: Touch = {};
  for (const k of UTM) { const v = clip(qs.get(k)); if (v) fromUrl[k] = v.toLowerCase(); }
  const el = document.querySelector<HTMLElement>('[data-attr-defaults]');
  let defaults: Touch = {};
  try { defaults = el ? JSON.parse(el.dataset.attrDefaults || '{}') : {}; } catch { defaults = {}; }

  const referrer = externalReferrer();
  const hasUtm = !!fromUrl.utm_source;
  const isCampaignPage = !!defaults.utm_source;
  const current = read<Touch>(sessionStorage, TOUCH);
  // Sem nada novo (navegação interna), mantém a origem já registada nesta visita.
  if (!hasUtm && !isCampaignPage && (!referrer || current)) return;

  const touch: Touch = {
    ...(hasUtm ? fromUrl : isCampaignPage ? { ...defaults, ...fromUrl } : {}),
    referrer,
    landing_page: clip(location.pathname, 300),
    ts: new Date().toISOString(),
  };
  write(sessionStorage, TOUCH, touch);

  if (analyticsAllowed()) {
    const first = read<Touch>(localStorage, FIRST);
    const expired = !first?.ts || Date.now() - new Date(first.ts).getTime() > FIRST_TTL;
    if (expired) write(localStorage, FIRST, touch);
  }
}

/** Origem a enviar com o lead: a desta visita e, se houver, a primeira. */
export function getAttribution(): Touch & { first_touch?: Touch } {
  // Sem origem registada (acesso direto): manda ao menos a página, para o servidor saber que foi "Direto".
  const touch = read<Touch>(sessionStorage, TOUCH) || { landing_page: clip(location.pathname, 300) };
  const first = analyticsAllowed() ? read<Touch>(localStorage, FIRST) : null;
  return { ...touch, ...(first ? { first_touch: first } : {}) };
}
