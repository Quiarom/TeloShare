use anchor_lang::prelude::*;

// TODO: After first `anchor build`, replace with the generated program ID:
//   solana-keygen pubkey target/deploy/proof_drop-keypair.json
declare_id!("7Ck4gpRm6fPL29zSB9ncbj152yrCNuMJPNaBcMrWYpek");

#[program]
pub mod proof_drop {
    use super::*;

    /// Record a new drop proof on-chain.
    /// Called by the sender after content is stored in Supabase.
    pub fn create_drop(
        ctx: Context<CreateDrop>,
        drop_id: String,
        content_hash: [u8; 32],
        access_mode: u8,
        recipient: Pubkey,
    ) -> Result<()> {
        require!(drop_id.len() == 36, ProofDropError::InvalidDropId);

        let account = &mut ctx.accounts.drop_account;
        let mut id_bytes = [0u8; 36];
        id_bytes.copy_from_slice(drop_id.as_bytes());

        account.drop_id = id_bytes;
        account.sender = ctx.accounts.sender.key();
        account.recipient = recipient;
        account.content_hash = content_hash;
        account.access_mode = access_mode;
        account.timestamp = Clock::get()?.unix_timestamp;
        account.status = 0; // active
        account.bump = ctx.bumps.drop_account;

        emit!(DropCreated {
            drop_id: drop_id.clone(),
            sender: ctx.accounts.sender.key(),
            timestamp: account.timestamp,
        });

        Ok(())
    }

    /// Mark a drop as opened. Sender or recipient can call this.
    pub fn mark_opened(ctx: Context<UpdateDrop>, _drop_id: String) -> Result<()> {
        let account = &mut ctx.accounts.drop_account;
        let signer_key = ctx.accounts.signer.key();
        require!(
            signer_key == account.sender || signer_key == account.recipient,
            ProofDropError::Unauthorized
        );
        account.status = 1; // opened
        Ok(())
    }

    /// Expire a drop. Only the sender can expire.
    pub fn expire_drop(ctx: Context<UpdateDrop>, _drop_id: String) -> Result<()> {
        let account = &mut ctx.accounts.drop_account;
        require!(
            ctx.accounts.signer.key() == account.sender,
            ProofDropError::Unauthorized
        );
        account.status = 2; // expired
        Ok(())
    }
}

// ── Accounts ──

#[derive(Accounts)]
#[instruction(drop_id: String)]
pub struct CreateDrop<'info> {
    #[account(
        init,
        payer = sender,
        space = DropAccount::SIZE,
        seeds = [b"drop", drop_id.as_bytes()],
        bump
    )]
    pub drop_account: Account<'info, DropAccount>,
    #[account(mut)]
    pub sender: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(drop_id: String)]
pub struct UpdateDrop<'info> {
    #[account(
        mut,
        seeds = [b"drop", drop_id.as_bytes()],
        bump = drop_account.bump
    )]
    pub drop_account: Account<'info, DropAccount>,
    pub signer: Signer<'info>,
}

// ── State ──

#[account]
pub struct DropAccount {
    pub drop_id: [u8; 36],      // UUID as UTF-8 bytes
    pub sender: Pubkey,          // 32 bytes
    pub recipient: Pubkey,       // 32 bytes — SystemProgram for public drops
    pub content_hash: [u8; 32], // SHA-256 of the content
    pub access_mode: u8,        // 0=public, 1=wallet, 2=email
    pub timestamp: i64,
    pub status: u8,             // 0=active, 1=opened, 2=expired
    pub bump: u8,
}

impl DropAccount {
    // 8 (discriminator) + 36 + 32 + 32 + 32 + 1 + 8 + 1 + 1 = 151
    pub const SIZE: usize = 8 + 36 + 32 + 32 + 32 + 1 + 8 + 1 + 1;
}

// ── Events ──

#[event]
pub struct DropCreated {
    pub drop_id: String,
    pub sender: Pubkey,
    pub timestamp: i64,
}

// ── Errors ──

#[error_code]
pub enum ProofDropError {
    #[msg("Drop ID must be exactly 36 characters (UUID v4 format)")]
    InvalidDropId,
    #[msg("Signer is not authorized to perform this action")]
    Unauthorized,
}
