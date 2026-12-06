// Fixed X Layer (chain 196) addresses of the TapeOut ecosystem. Deployed Kedgeline addresses live in deployments/xlayer.json.
export const XLAYER = {
  chainId: 196,
  rpcs: ['https://rpc.xlayer.tech', 'https://xlayer.drpc.org', 'https://196.rpc.thirdweb.com'],
  explorer: 'https://www.oklink.com/xlayer',
  factory: '0x1f09DAeFA827f02CBb40967cc91b259763760761',
  circuitBeacon: '0xf70d1ed4f62CF3780157B0b421b7E2F45bD0991C',
  circuitImpl: '0x977f217887E085D298Cb3819cDAD5A0ee35F29B2',
  transistorBeacon: '0x1059Ad62cAbB6a6925bb65aA617300556c60A51B',
  opener: '0x536adD8F30f03b69f6fbF29d425A816A0dC50106',
  erc6551Registry: '0x000000006551c19487814612e58FE06813775758',
  hub: '0xe61A9C7213a6Aa616C246a2B569e555B417b25ee',
  siteRegistry: '0xd6EFb7adCc9c83dC4924Ad56f6a8E4e969b9ADB6',
  domainBinding: '0x68809Fd2fb343aA57D0aeB7f33Defe477c9666f9',
  usdt0: '0x779Ded0c9e1022225f8E0630b35a9b54bE713736',
  multicall3: '0xcA11bde05977b3631167028862bE2a173976CA11',
  bem: '0x60e62Efa9405d6873C5deaBD4E6CC91c25363952',
  hubProcessor212: '0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21',
  referenceProcessor41: '0xEAB9f1FBa310DBFD80Cd2090679C80f155257f88',
} as const satisfies Record<string, string | number | readonly string[]>;
export type Addr = `0x${string}`;
