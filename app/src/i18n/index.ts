import { useSyncExternalStore } from 'react';
import { zh } from './zh';
export type Lang = 'en' | 'zh';
const KEY = 'kedgeline.lang';
let lang: Lang = (() => { try { const s = localStorage.getItem(KEY); if (s === 'zh' || s === 'en') return s; } catch { /* private mode */ } return typeof navigator !== 'undefined' && /^zh/i.test(navigator.language) ? 'zh' : 'en'; })();
const subs = new Set<() => void>();
export const getLang = () => lang;
export function setLang(l: Lang) { lang = l; try { localStorage.setItem(KEY, l); } catch { /* private mode */ } document.documentElement.lang = l === 'zh' ? 'zh-Hans' : 'en'; subs.forEach((f) => f()); window.dispatchEvent(new Event('kedgeline-lang')); }
export const useLang = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang);
/** Translate an English string. Unknown strings stay in English rather than showing a wrong guess. */
export const tr = (s: string): string => (lang === 'zh' ? zh[s] ?? s : s);
/** Translate a string with {0}, {1} placeholders. */
export const trf = (s: string, ...a: (string | number)[]) => tr(s).replace(/\{(\d+)\}/g, (_, i) => String(a[Number(i)]));
if (typeof document !== 'undefined') document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : 'en';
