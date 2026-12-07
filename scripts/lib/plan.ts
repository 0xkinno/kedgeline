// The vessels Kedgeline deploys. Wages are at demo scale: 0.06 USD₮0 per berth per month, so a day wage is exactly 0.002 USD₮0.
export const MONTHLY = 60_000n;      // base units, divisible by 30
export const FARE = 12_000n;          // 0.012 USD₮0
export const TERM_DAYS = 330;
export const SHARE = 4n * MONTHLY + FARE;

export interface VesselPlan { key: string; name: string; imo: bigint; shipDay: number; th: number; berths: number; crew: Array<'CREW_A' | 'CREW_B'>; running: bigint; note: string; lock?: boolean }
export const VESSELS: VesselPlan[] = [
  { key: 'coral', name: 'MV Coral Meridian', imo: 9741063n, shipDay: 86400, th: 0, berths: 2, crew: ['CREW_A', 'CREW_B'], running: 40_000n, note: 'real scale: one ship day is 24 hours, 60 unpaid days light the flare, settled by anyone each ship day' },
  { key: 'tern1', name: 'MV Quiet Tern', imo: 9741075n, shipDay: 20, th: 6, berths: 2, crew: ['CREW_A', 'CREW_B'], running: 8_000n, note: 'demo scale: 20-second ship days, 3 unpaid days light the flare; the recorded voyage' },
  { key: 'tern2', name: 'MV Quiet Tern II', imo: 9741087n, shipDay: 20, th: 6, berths: 2, crew: [], running: 8_000n, note: 'open to judges: sign on with your own wallet, wages arrive for two days, then stop' },
  { key: 'tern3', name: 'MV Quiet Tern III', imo: 9741099n, shipDay: 20, th: 6, berths: 2, crew: [], running: 8_000n, note: 'spare demo vessel for judges' },
  { key: 'dawn', name: 'MV Harbour Dawn', imo: 9741113n, shipDay: 86400, th: 2, berths: 1, crew: [], running: 8_000n, note: 'real scale with a 30-day threshold: 24-hour ship days, 30 unpaid days light the flare; added after the practitioner review asked for an earlier release' },
  { key: 'drill', name: 'MV Slack Water', imo: 9741101n, shipDay: 20, th: 0, berths: 3, crew: [], running: 0n, lock: false, note: 'refusal drill: three berths, reserve locked later by scripts/refusals.ts' },
];
export const FEE_BPS = 50;
export const reserveFor = (berths: number) => BigInt(berths) * SHARE;
export const reserveToLock = (v: VesselPlan) => (v.lock === false ? 0n : reserveFor(v.berths));
export const drillReserve = (n = 3) => reserveFor(n);
export const feeOn = (amount: bigint) => (amount * BigInt(FEE_BPS)) / 10_000n;
