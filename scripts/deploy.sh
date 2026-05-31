#!/usr/bin/env bash
# TeLoShare — Anchor devnet deploy script
# Run from the repo root: bash scripts/deploy.sh
set -e

# Prerequisites:
#   solana-cli: sh -c "$(curl -sSfL https://release.solana.com/v1.18.0/install)"
#   anchor-cli: cargo install --git https://github.com/coral-xyz/anchor --tag v0.30.0 anchor-cli
#   funded wallet: solana airdrop 2

echo "==> Configuring Solana CLI for devnet..."
solana config set --url devnet

echo "==> Checking wallet..."
solana address
echo "Balance:"
solana balance
echo "(Need ~2 SOL. Run 'solana airdrop 2' if low.)"

echo ""
echo "==> Building Anchor program..."
NO_DNA=1 anchor build

echo ""
echo "==> Running tests (localnet)..."
# Skip if no test environment: pass --skip-build to avoid double build
NO_DNA=1 anchor test --skip-build || {
  echo "WARNING: Tests failed or skipped. Continuing to deploy..."
}

echo ""
echo "==> Deploying to devnet..."
NO_DNA=1 anchor deploy

echo ""
echo "============================================================"
echo "DEPLOY COMPLETE — update these 4 locations with the new ID:"
echo "============================================================"
echo ""
echo "  1. .env"
echo "     VITE_PROOFDROP_PROGRAM_ID=<NEW_PROGRAM_ID>"
echo ""
echo "  2. programs/proof_drop/src/lib.rs"
echo "     declare_id!(\"<NEW_PROGRAM_ID>\");"
echo ""
echo "  3. Anchor.toml"
echo "     [programs.devnet]"
echo "     proof_drop = \"<NEW_PROGRAM_ID>\""
echo ""
echo "  4. src/idl/proof_drop.json"
echo "     \"metadata\": { \"address\": \"<NEW_PROGRAM_ID>\" }"
echo ""
echo "Then: anchor build && pnpm build"
echo "Then: copy the IDL from target/idl/proof_drop.json to src/idl/proof_drop.json"
