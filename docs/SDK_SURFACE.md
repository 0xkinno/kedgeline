# SDK_SURFACE

Every TapeOut feature the project touches, where, and whether it is live. "Not used, so not claimed" is listed as such.

| Feature | Where | State |
|---|---|---|
| Circuit format TAP-02 (NAND, LATCH) | `src/core/tap02.ts`, `src/core/net.ts`, `src/chips/flare.ts`, `src/chips/gangway.ts` | Live |
| `step()` in the money path | `contracts/src/KedgelineBase.sol:263`, `contracts/src/KedgelineChest.sol:256`, `contracts/src/KedgelineCrew.sol:222` | Live |
| `eval()` of Gangway | `contracts/src/KedgelineChest.sol` sign-on check, `scripts/prove-gangway.ts` | Live |
| Circuit NFTs as berth chips | `contracts/src/KedgelineChest.sol:107` (`onERC721Received`), `:216` (hand to crew) | Live |
| ERC-6551 containers as wage accounts | `contracts/src/KedgelineChest.sol:116` (`OPENER.accountOf`), `app/src/lib/actions.ts` (`allotmentHome`) | Live |
| TapeSend through DeWebHub | `contracts/src/KedgelineCrew.sol:211` (`HUB.send`), `app/src/lib/chain.ts` (`loadInbox`) | Live |
| Container opener | `scripts/deploy.ts` (harbour), `app/src/lib/actions.ts` (berth accounts) | Live |
| TapeKit | Gateway link for the onchain copy | Designed until the site is published |
| DeWEB | `scripts/deweb-publish.ts` | Designed until the site is published |
| FabX | none | Not used, so not claimed |
| TapeCode | none | Not used, so not claimed |
| REF circuits | none; the counter is local gates | Not used, so not claimed |
