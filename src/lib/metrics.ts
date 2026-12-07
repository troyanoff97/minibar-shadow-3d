type Goal = 'package_light' | 'package_hard' | 'contact_whatsapp' | 'contact_phone' | 'inquiry_accepted';
type YandexTag = {
  (...args: unknown[]): void;
  a?: unknown[][];
  l?: number;
};
declare global {
  interface Window { ym?: YandexTag }
}

const counter = Number(import.meta.env.VITE_METRICA_ID);
const site = 'https://minibar.kz';
export const analyticsAvailable = import.meta.env.VITE_INDEXABLE === 'true'
  && Number.isSafeInteger(counter) && counter > 0;
let enabled = false;

export function setAnalytics(allow: boolean) {
  if (!analyticsAvailable || location.origin !== site || enabled === allow) return;
  enabled = allow;
  if (!allow) {
    if (window.ym?.a) window.ym.a.length = 0;
    window.ym?.(counter, 'destruct');
    return;
  }
  if (!window.ym) {
    const queue: YandexTag = (...args) => { (queue.a ??= []).push(args); };
    queue.l = Date.now();
    window.ym = queue;
    const script = document.createElement('script');
    script.async = true;
    script.referrerPolicy = 'origin';
    script.src = 'https://mc.yandex.ru/metrika/tag.js';
    document.head.append(script);
  }
  window.ym(counter, 'init', {
    defer: true, clickmap: false, webvisor: false, trackLinks: false, trackHash: false,
    ecommerce: false, sendTitle: false,
  });
  const landing = new URL(site);
  const source = new URLSearchParams(location.search);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) {
    const value = source.get(key);
    if (value && /^[\p{L}\p{N} _.~-]{1,80}$/u.test(value)) landing.searchParams.set(key, value);
  }
  const referrer = /^https?:\/\//i.test(document.referrer) ? new URL(document.referrer).origin : '';
  window.ym(counter, 'hit', landing.href, { referer: referrer, title: 'MINI BAR' });
}

export function trackGoal(goal: Goal) {
  if (!enabled) return;
  try { window.ym?.(counter, 'reachGoal', goal); } catch { /* Booking works if analytics fails. */ }
}
