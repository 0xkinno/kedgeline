// EIP-712 shapes shared by the scripts and the app. The chest verifies these with SignatureChecker (EOA or ERC-1271).
import { keccak256, toHex, type Hex } from 'viem';
export const TERMS_TEXT = 'Kedgeline articles v1: wage per month, fare home, term in ship days; four months of wages and the fare are locked before sign-on.';
export const TERMS_HASH: Hex = keccak256(toHex(TERMS_TEXT));
export const articlesTypes = {
  Articles: [
    { name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }, { name: 'crew', type: 'address' },
    { name: 'monthlyWage', type: 'uint128' }, { name: 'fare', type: 'uint128' }, { name: 'termDays', type: 'uint32' }, { name: 'termsHash', type: 'bytes32' },
  ],
} as const;
export const testimonyTypes = { Testimony: [{ name: 'vesselId', type: 'uint256' }, { name: 'kind', type: 'uint8' }, { name: 'day', type: 'uint32' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const repatTypes = { Repatriation: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const repatConfirmTypes = { RepatriationConfirm: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const signOffTypes = { SignOff: [{ name: 'vesselId', type: 'uint256' }, { name: 'berthIndex', type: 'uint32' }] } as const;
export const domain = (chest: `0x${string}`) => ({ name: 'Kedgeline', version: '1', chainId: 196, verifyingContract: chest }) as const;
export const ACCOUNT_IMPL = '0xac4f791353ee9f06e2c50ae4c34680d28ea52a57' as const;
