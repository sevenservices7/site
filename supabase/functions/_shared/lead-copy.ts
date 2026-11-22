// Textos legíveis das respostas da pré-qualificação (para e-mail da equipa e nota no Kommo).
export const TOPICS: Record<string, string> = {
  visto: 'Vir para Portugal / visto', residencia: 'Autorização de residência / renovação', familia: 'Reagrupamento familiar',
  nacionalidade: 'Nacionalidade portuguesa', documentos: 'NIF, NISS e primeiros documentos', empresa: 'Abrir empresa / contabilidade',
  irs: 'IRS / impostos', carta: 'Carta de condução / veículo', consular: 'Serviços consulares brasileiros', juridico: 'Problema jurídico / recurso', outro: 'Outro',
};
export const URGENCY: Record<string, string> = { urgente: 'Urgente (prazo ou notificação)', semanas: 'Nas próximas semanas', meses: 'Nos próximos meses', pesquisando: 'Só pesquisando' };
export const LOCATION: Record<string, string> = { portugal: 'Em Portugal', brasil: 'No Brasil', outro: 'Em outro país' };
export const CONSULTED: Record<string, string> = { nao: 'Não', nao_resolveu: 'Sim, mas não resolveu', comparando: 'Sim, está comparando' };
export const CONTACT: Record<string, string> = { whatsapp: 'WhatsApp', email: 'E-mail', ligacao: 'Ligação' };
export const label = (map: Record<string, string>, v?: string | null) => (v ? map[v] ?? v : '—');
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

// Nome de cada origem na etiqueta do Kommo ("Origem - Instagram").
const SOURCE_NAMES: [RegExp, string][] = [
  [/instagram|^ig$/, 'Instagram'], [/facebook|^fb$|meta/, 'Facebook'], [/tiktok/, 'TikTok'], [/youtube|youtu\.be/, 'YouTube'],
  [/linkedin|lnkd/, 'LinkedIn'], [/whatsapp|wa\.me/, 'WhatsApp'], [/google/, 'Google'], [/bing/, 'Bing'],
  [/chatgpt|openai|perplexity|claude|gemini/, 'IA'], [/email|newsletter|resend/, 'E-mail'],
];
function sourceName(v: string): string | undefined {
  const s = (v || '').toLowerCase();
  return SOURCE_NAMES.find(([re]) => re.test(s))?.[1];
}

/**
 * Etiqueta de origem para o Kommo: UTM primeiro, depois o site que mandou a pessoa; sem nada, "Direto".
 * Leads de versões do site sem esta medição (sem landing_page) ficam sem etiqueta, para não parecerem "Direto".
 */
export function originTag(l: any): string | undefined {
  if (!l.utm_source && !l.referrer && !l.landing_page) return undefined;
  if (l.utm_source) return `Origem - ${sourceName(l.utm_source) || l.utm_source.slice(0, 30)}`;
  if (l.referrer) return `Origem - ${sourceName(l.referrer) || 'Outro site'}`;
  return 'Origem - Direto';
}

/** Origem em texto, para a nota do Kommo e o e-mail da equipa. */
export function originText(l: any): string {
  const utm = [l.utm_source, l.utm_medium, l.utm_campaign, l.utm_content, l.utm_term].filter(Boolean).join(' / ');
  if (!utm && !l.referrer && !l.landing_page) return 'não medida';
  const parts = [utm || (l.referrer ? `site ${l.referrer}` : 'direto (sem link marcado)')];
  if (l.landing_page) parts.push(`entrou por ${l.landing_page}`);
  const f = l.first_touch;
  if (f && (f.utm_source || f.referrer)) {
    const first = [f.utm_source, f.utm_medium, f.utm_campaign].filter(Boolean).join(' / ') || `site ${f.referrer}`;
    if (first !== utm) parts.push(`primeira visita: ${first}`);
  }
  return parts.join(' · ');
}

export function leadSummary(l: any): string {
  return [
    `Nome: ${l.name}`, `WhatsApp: ${l.phone || '—'}`, `E-mail: ${l.email}`,
    `Autorizou contato (WhatsApp/e-mail): ${l.whatsapp_consent ? 'sim' : 'não'}`,
    `Assunto: ${label(TOPICS, l.topic)}`, `Urgência: ${label(URGENCY, l.urgency)}`, `Onde está: ${label(LOCATION, l.location)}`,
    `Já consultou outra empresa: ${label(CONSULTED, l.consulted_others)}`, `Prefere contato por: ${label(CONTACT, l.preferred_contact)}`,
    `Unidade: ${l.unit_slug || 'sem preferência'}`, `Idioma: ${l.language || '—'}`, `Página: ${l.page || '—'}`,
    `Origem: ${originText(l)}`,
    l.message ? `Caso: ${l.message}` : '',
  ].filter(Boolean).join('\n');
}
