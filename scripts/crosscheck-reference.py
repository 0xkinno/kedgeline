#!/usr/bin/env python3
"""Cross-check the Flare and Gangway netlists against the official TAP-02 reference implementation.
Reads data/netlists.json (written by scripts/build-netlists.ts) and replays every state/input pair."""
import json, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / "third_party" / "tap-02"))
import reference as ref  # noqa: E402

nl = json.loads((root / "data" / "netlists.json").read_text())
# TypeScript model results, produced by build-netlists.ts, for comparison
report = {}
ok = True
for name in ("flare", "gangway"):
    c = nl[name]
    data = bytes.fromhex(c["netlist"][2:])
    circ = ref.load(data, c["nIn"], c["nOut"])
    expect_state = c["nState"]
    assert circ.n_state == expect_state, (name, circ.n_state, expect_state)
    compared = mism = 0
    model = json.loads((root / "data" / f"model-{name}.json").read_text())
    if name == "flare":
        for s in range(1 << expect_state):
            for i in range(1 << c["nIn"]):
                ns, out = ref.beat(circ, ref.unpack(bytes([s]), expect_state), ref.unpack(bytes([i]), c["nIn"]))
                got = (ref.pack(ns)[0], ref.pack(out)[0])
                want = tuple(model[s * 256 + i])
                compared += 1
                if got != want:
                    mism += 1
    else:
        for i in range(1 << c["nIn"]):
            ns, out = ref.beat(circ, [], ref.unpack(bytes([i]), c["nIn"]))
            compared += 1
            if ref.pack(out)[0] != model[i]:
                mism += 1
    report[name] = {"compared": compared, "mismatches": mism, "gates": circ.n_gates}
    ok = ok and mism == 0
(root / "data" / "crosscheck-reference.json").write_text(json.dumps(report, indent=2) + "\n")
print(json.dumps(report, indent=2))
sys.exit(0 if ok else 1)
