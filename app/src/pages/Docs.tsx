import { Page, H1, Lede, Plate, Section, AddrLink } from '../components/ui';
import { F, DEP, CHEST, XLAYER } from '../lib/data';

const GH = 'https://github.com/0xkinno/kedgeline/blob/main';
const Code = ({ children }: { children: string }) => <pre tabIndex={0} className="num scroll-x rounded-xl bg-[#1d1928] p-4 text-[12.5px] leading-[20px] text-paper">{children}</pre>;
export default function Docs() {
  return (
    <Page>
      <div className="section-mark mb-2">Docs</div>
      <H1>How it works, and how to check it</H1>
      <Lede>For builders and reviewers. Everything here points at a file in the repository or a contract on X Layer.</Lede>
      <div className="grid gap-8">
        <Plate><div className="grid gap-3 p-5 sm:p-6"><Section n="01" title="The three chips" />
          <p><b>Gangway</b> ({F.chips.gangway.nand} NAND, no state) takes six conditions and says whether a sailor may sign on, or which of six refusal codes applies. <b>Flare</b> ({F.chips.flare.nand} NAND and {F.chips.flare.latch} latches) is the day counter and the latch. <b>Berth</b> is a one-gate circuit whose token is the sailor's wage account.</p>
          <p>Flare inputs, in order: TICK, PAID, ABOARD, TESTIMONY, REPAT, then three bits that pick the threshold from {F.chips.thresholdsDays.join(', ')} days. Outputs: PAY_DAY, ACCRUE, ABANDONED, RELEASE, WARN, SURPLUS_OK. State is a six-bit counter and the latch A, packed least significant bit first.</p>
          <p>The chest keeps the state byte and calls <code className="num">step(circuitId, state, inputs)</code> on processor #212 for every ship day. The format has no <code className="num">beat()</code> call that stores state for a contract, so the chest stores it.</p>
          <p><a className="link-lamp" href={`${GH}/src/chips/flare.ts`} target="_blank" rel="noreferrer noopener">src/chips/flare.ts</a> · <a className="link-lamp" href={`${GH}/src/chips/gangway.ts`} target="_blank" rel="noreferrer noopener">src/chips/gangway.ts</a> · <a className="link-lamp" href={`${GH}/src/core/tap02.ts`} target="_blank" rel="noreferrer noopener">src/core/tap02.ts</a></p>
        </div></Plate>
        <Plate><div className="grid gap-3 p-5 sm:p-6"><Section n="02" title="Contracts" />
          <p>The chest is split in three files to fit the size limit: a base with storage and checks, a crew module reached by delegatecall, and the chest itself. There is no owner, no pause and no upgrade path. Signatures are EIP-712 and checked with ERC-1271 support.</p>
          <p><a className="link-lamp" href={`${GH}/contracts/src/KedgelineChest.sol`} target="_blank" rel="noreferrer noopener">KedgelineChest.sol</a> · <a className="link-lamp" href={`${GH}/contracts/src/KedgelineCrew.sol`} target="_blank" rel="noreferrer noopener">KedgelineCrew.sol</a> · <a className="link-lamp" href={`${GH}/contracts/src/KedgelineBase.sol`} target="_blank" rel="noreferrer noopener">KedgelineBase.sol</a> · <a className="link-lamp" href={`${GH}/src/chain/chest.abi.json`} target="_blank" rel="noreferrer noopener">ABI</a></p>
          <p>Wages move as USD₮0 to a deterministic ERC-6551 account for each berth chip. The sailor receives the chip at sign-on, so the sailor controls the account. If a transfer is ever frozen by the token, the amount is kept as pull credit for that account.</p>
        </div></Plate>
        <Plate><div className="grid gap-3 p-5 sm:p-6"><Section n="03" title="Addresses" />
          <dl className="grid gap-2 text-[13px]">
            {[['Processor #212', XLAYER.hubProcessor212], ['Wage chest', CHEST], ['DeWebHub', XLAYER.hub], ['Container opener', XLAYER.opener], ['ERC-6551 registry', XLAYER.erc6551Registry], ['USD₮0', XLAYER.usdt0]].map(([k, a]) => (<div key={k as string} className="flex flex-wrap gap-x-3"><dt className="label w-[150px] text-ink/60">{k}</dt><dd className="min-w-0 break-all">{a ? <AddrLink a={a as string} label={a as string} /> : <span className="num">pending</span>}</dd></div>))}
            {DEP && <div className="flex flex-wrap gap-x-3"><dt className="label w-[150px] text-ink/60">Circuits</dt><dd className="num">Gangway #{DEP.circuits.gangway.id}, Flare #{DEP.circuits.flare.id}, Harbour #{DEP.circuits.harbour.id}</dd></div>}
          </dl>
        </div></Plate>
        <Plate><div className="grid gap-3 p-5 sm:p-6"><Section n="04" title="Verify it yourself" />
          <p>Ask X Layer to run any Flare beat. State 0x00 with input 0x05 is the pinned canary: it must return state 0x01 and outputs 0x02.</p>
          <Code>{`cast call ${XLAYER.hubProcessor212} \\\n  "step(uint256,bytes,bytes)(bytes,bytes)" ${DEP?.circuits?.flare?.id ?? '<flare id>'} 0x00 0x05 \\\n  --rpc-url https://rpc.xlayer.tech`}</Code>
          <p>Or open <a className="link-lamp" href="#/proof">the proof page</a> and run the checks in the browser, or call <a className="link-lamp" href="/api/verify" target="_blank" rel="noreferrer noopener">/api/verify</a>. To rebuild the numbers, clone the repository and run:</p>
          <Code>{`npm ci\nnpm test\nnpm run facts -- --check`}</Code>
        </div></Plate>
      </div>
    </Page>
  );
}
