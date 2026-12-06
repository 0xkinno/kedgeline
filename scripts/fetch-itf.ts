// Re-fetch the ITF public abandonment list and write data/cases.csv with today's retrieval date.
import { writeFileSync, mkdirSync } from 'node:fs';
const URL_ = 'https://www.itfseafarers.org/en/directories/abandonment-list';
const retrieved = new Date().toISOString().slice(0, 10);
const html = await (await fetch(URL_)).text();
const tbody = html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>'));
const rows = [...tbody.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim()));
const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
const head = 'vessel,imo,flag,port,country,months_owed,seafarers,nationalities,reported,reported_year,status,source_url,retrieved,set';
const out = rows.filter((r) => r.length >= 9).map((r) => {
  const [vessel, imo, flag, port, country, owed, crew, nat, reported, status] = r;
  const months = (owed.match(/([\d.]+)\s*month/i) ?? [])[1] ?? '';
  const year = (reported.match(/(\d{4})/) ?? [])[1] ?? '';
  return [vessel, imo, flag, port, country, months, crew, nat, reported, year, status, URL_, retrieved, 'wild'].map(esc).join(',');
});
mkdirSync('data', { recursive: true });
writeFileSync('data/cases.csv', [head, ...out].join('\n') + '\n');
console.log(`wrote ${out.length} cases from ${URL_}, retrieved ${retrieved}`);
