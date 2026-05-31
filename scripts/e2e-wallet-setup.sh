#!/usr/bin/env bash
# Generate (or regenerate) the Playwright e2e test wallet.
# Run once from repo root: bash scripts/e2e-wallet-setup.sh
#
# Output: .e2e-wallet.json  ← gitignored, never commit
# The public key is printed so you can airdrop SOL to it for on-chain tests.
set -e

WALLET_FILE=".e2e-wallet.json"

if [ -f "$WALLET_FILE" ]; then
  echo "  Existing wallet: $(solana-keygen pubkey $WALLET_FILE)"
  read -r -p "  Regenerate? [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || { echo "Keeping existing wallet."; exit 0; }
fi

solana-keygen new --no-bip39-passphrase --silent --outfile "$WALLET_FILE"
PUBKEY=$(solana-keygen pubkey "$WALLET_FILE")

echo ""
echo "E2E wallet created: $PUBKEY"
echo "File: $WALLET_FILE (gitignored)"
echo ""
echo "To fund for on-chain Anchor tests (optional):"
echo "  solana airdrop 2 $PUBKEY --url devnet"
echo ""
echo "Run tests:"
echo "  pnpm test:e2e"
