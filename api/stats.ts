import { stats, json } from './_lib.js';
export default async function handler(_req: unknown, res: any) {
  try { json(res, await stats()); } catch (e: any) { json(res, { error: String(e?.shortMessage ?? e?.message ?? e) }, 502); }
}
