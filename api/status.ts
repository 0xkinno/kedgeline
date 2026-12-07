import { measure, json } from './_lib.js';
import { relayerStatus } from './relay.js';
export default async function handler(_req: unknown, res: any) {
  try { const m = await measure(); const relay = await relayerStatus().catch(() => ({ configured: false })); json(res, { ...m, relay, ok: m.checks.every((c) => c.ok) }); }
  catch (e: any) { json(res, { ok: false, error: String(e?.shortMessage ?? e?.message ?? e) }, 502); }
}
