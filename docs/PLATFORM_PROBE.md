# PLATFORM_PROBE

Chain facts read live from X Layer (chain 196) and recorded with the script that read them.

| Item | Value |
|---|---|
| Chain id | 196 |
| RPCs | `https://rpc.xlayer.tech`, `https://xlayer.drpc.org`, `https://196.rpc.thirdweb.com` |
| Explorer | `https://www.oklink.com/xlayer` |
| Factory | `0x1f09DAeFA827f02CBb40967cc91b259763760761` |
| Processor used | #212 `0xAa13ae45b0B2D52f210Ad7Ef12997113a0ebAF21` |
| Container opener | `0x536adD8F30f03b69f6fbF29d425A816A0dC50106`, fee 0.08 OKB |
| ERC-6551 registry | `0x000000006551c19487814612e58FE06813775758` |
| DeWebHub | `0xe61A9C7213a6Aa616C246a2B569e555B417b25ee` |
| USD₮0 | `0x779Ded0c9e1022225f8E0630b35a9b54bE713736` |
| Multicall3 | `0xcA11bde05977b3631167028862bE2a173976CA11` |
| Fees read at deploy time | mint price 0, transistor protocol fee 0.00066 OKB per mint call, tape-out fee 0.0013 OKB, opener 0.08 OKB |

Cost plan for the full deployment is printed by `scripts/deploy.ts --live --plan` from live reads and saved to `deployments/plan-live.json`.
