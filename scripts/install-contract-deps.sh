#!/usr/bin/env bash
# Fetch the Solidity dependencies (forge-std, OpenZeppelin 5.1) into contracts/lib. Run once after a clean clone.
set -euo pipefail
cd "$(dirname "$0")/../contracts"
mkdir -p lib && cd lib
[ -d forge-std ] || { git clone -q --depth 1 https://github.com/foundry-rs/forge-std.git forge-std && rm -rf forge-std/.git; }
[ -d openzeppelin-contracts ] || { git clone -q --depth 1 --branch v5.1.0 https://github.com/OpenZeppelin/openzeppelin-contracts.git openzeppelin-contracts && rm -rf openzeppelin-contracts/.git; }
echo "contract dependencies ready"
