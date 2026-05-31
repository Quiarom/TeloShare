import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram } from '@solana/web3.js';
import { assert } from 'chai';

// TODO: import generated type after `anchor build`
// import { TeLoShare } from '../target/types/proof_drop';

describe('proof_drop', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  // TODO: uncomment after anchor build + IDL generation
  // const program = anchor.workspace.TeLoShare as Program<TeLoShare>;

  it('placeholder — run anchor build first', async () => {
    console.log('Run `anchor build` to generate IDL, then update this test file.');
    assert.ok(true);
  });

  // Example test (uncomment after build):
  //
  // it('creates a drop proof', async () => {
  //   const dropId = '550e8400-e29b-41d4-a716-446655440000'; // valid UUID v4
  //   const contentHash = Array(32).fill(0xab);
  //   const accessMode = 0; // public
  //   const recipient = SystemProgram.programId;
  //
  //   const [dropPda] = PublicKey.findProgramAddressSync(
  //     [Buffer.from('drop'), Buffer.from(dropId)],
  //     program.programId
  //   );
  //
  //   const tx = await program.methods
  //     .createDrop(dropId, contentHash, accessMode, recipient)
  //     .accounts({
  //       dropAccount: dropPda,
  //       sender: provider.wallet.publicKey,
  //       systemProgram: SystemProgram.programId,
  //     })
  //     .rpc();
  //
  //   const account = await program.account.dropAccount.fetch(dropPda);
  //   assert.equal(account.accessMode, 0);
  //   assert.equal(account.status, 0);
  //   console.log('tx:', tx);
  // });
});
