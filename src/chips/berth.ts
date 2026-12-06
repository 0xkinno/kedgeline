import { Net } from '../core/net';
import type { Circuit } from '../core/tap02';

/** One NAND gate with both pins on the same input: an inverter. Its job is to be an NFT whose ERC-6551
 *  container is a crew member's berth account (and a TapeSend endpoint), so the logic is irrelevant. */
export function compileBerth(): Circuit {
  const recs = [{ op: 0 as const, a: 2, b: 2 }];
  return { nIn: 1, nOut: 1, recs };
}
export function compileSite(): Circuit { return compileBerth(); }
export function compileHarbour(): Circuit { return compileBerth(); }
export { Net };
