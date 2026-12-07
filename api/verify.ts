import { measure, json } from './_lib.js';
export default async function handler(_req: unknown, res: any) {
  try { const m = await measure(); json(res, { ...m, ok: m.checks.every((c) => c.ok) }); }
  catch (e: any) { json(res, { ok: false, error: String(e?.shortMessage ?? e?.message ?? e) }, 502); }
}
