#!/usr/bin/env python3
"""Merge the chest and crew-module ABIs (the chest forwards crew calls by delegatecall) and write the deployable bytecode."""
import json, subprocess, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
subprocess.run(["forge", "build"], cwd=root / "contracts", check=True, capture_output=True)
def art(n): return json.loads((root / "contracts" / "out" / f"{n}.sol" / f"{n}.json").read_text())
chest, crew = art("KedgelineChest"), art("KedgelineCrew")
seen, merged = set(), []
for item in chest["abi"] + crew["abi"]:
    if item["type"] == "constructor": continue
    key = (item["type"], item.get("name"), json.dumps(item.get("inputs"), sort_keys=True))
    if key in seen: continue
    seen.add(key); merged.append(item)
merged.append(next(i for i in chest["abi"] if i["type"] == "constructor"))
(root / "src" / "chain" / "chest.abi.json").write_text(json.dumps(merged, indent=1) + "\n")
(root / "src" / "chain" / "chest.bytecode.json").write_text(json.dumps({"bytecode": chest["bytecode"]["object"], "crewRuntimeBytes": (len(crew["deployedBytecode"]["object"]) - 2) // 2, "chestRuntimeBytes": (len(chest["deployedBytecode"]["object"]) - 2) // 2}) + "\n")
print("abi entries", len(merged), "chest runtime", (len(chest["deployedBytecode"]["object"]) - 2) // 2, "crew runtime", (len(crew["deployedBytecode"]["object"]) - 2) // 2)
