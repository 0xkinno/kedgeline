import { useCallback, useEffect, useRef, useState } from 'react';
import { loadVessel, loadBerth, readChest, client } from './chain';
import { CHEST } from './data';

export function usePoll<T>(fn: () => Promise<T>, deps: unknown[], ms = 5000) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const fnRef = useRef(fn); fnRef.current = fn;
  const tick = useCallback(async () => { try { setData(await fnRef.current()); setError(null); setAt(Date.now()); } catch (e: any) { setError(String(e?.shortMessage ?? e?.message ?? e)); } }, []);
  useEffect(() => { if (!CHEST) return; let on = true; const run = async () => { if (on) await tick(); }; run(); const id = window.setInterval(run, ms); return () => { on = false; window.clearInterval(id); }; }, [...deps, ms, tick]);
  return { data, error, at, refresh: tick };
}
export const useVessel = (id: bigint | null) => usePoll(async () => (id == null ? null : await loadVessel(id)), [String(id)]);
export const useBerth = (id: bigint | null, i: number) => usePoll(async () => (id == null ? null : await loadBerth(id, i)), [String(id), i]);
export async function vesselLog(id: bigint, n: number) {
  const v = await readChest(client, 'vessel', [id]);
  const count = Number(v.logCount); const start = Math.max(0, count - n);
  return (await readChest(client, 'log', [id, BigInt(start), BigInt(count - start)])) as { ts: number; kind: number; berth: number; amount: bigint }[];
}
