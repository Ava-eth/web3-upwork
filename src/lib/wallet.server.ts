import { isAddress } from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { WALLET_GAS_WORK, isSupportedDeposit, quoteWork } from "@/lib/wallet-config";
import { computeApplyCost, POSTING_FEE_WORK, ESTIMATED_GAS_WORK } from "@/lib/apply-fees";

const enc = new TextEncoder();
const dec = new TextDecoder();

function requireSecret() {
  const secret = process.env["CUSTODIAL_WALLET_KEY"];
  if (!secret) throw new Error("Custodial wallet encryption key is not configured.");
  return secret;
}

async function aesKey() {
  const material = await crypto.subtle.digest("SHA-256", enc.encode(requireSecret()));
  return crypto.subtle.importKey("raw", material, "AES-GCM", false, ["encrypt", "decrypt"]);
}

function toB64(bytes: Uint8Array) {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}

function fromB64(value: string) {
  return Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
}

async function encryptKey(privateKey: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await aesKey();
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(privateKey)),
  );
  return `${toB64(iv)}.${toB64(cipher)}`;
}

/** Only ever used by privileged server operations (sweeps / settlements). */
export async function decryptKey(payload: string) {
  const [ivPart, cipherPart] = payload.split(".");
  if (!ivPart || !cipherPart) throw new Error("Malformed key payload");
  const key = await aesKey();
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromB64(ivPart) },
    key,
    fromB64(cipherPart),
  );
  return dec.decode(plain);
}

function normalise(address: string) {
  if (!isAddress(address)) throw new Error("Invalid wallet address");
  return address.toLowerCase();
}

export type WalletSummary = {
  depositAddress: string;
  label: string | null;
  imported: boolean;
  workBalance: number;
  workStaked: number;
  isPremium: boolean;
  balances: { chain_id: number; token_symbol: string; amount: number }[];
  transactions: any[];
  applyCost: ReturnType<typeof computeApplyCost>;
};

async function ensureWalletRow(owner: string) {
  const { data: existing } = await supabaseAdmin
    .from("custodial_wallets")
    .select("deposit_address, label, imported")
    .eq("owner_address", owner)
    .maybeSingle();
  if (existing) return existing;

  const pk = generatePrivateKey();
  const account = privateKeyToAccount(pk);
  const encrypted = await encryptKey(pk);

  const { data, error } = await supabaseAdmin
    .from("custodial_wallets")
    .insert({
      owner_address: owner,
      deposit_address: account.address.toLowerCase(),
      encrypted_key: encrypted,
    })
    .select("deposit_address, label, imported")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function getWallet(ownerAddress: string): Promise<WalletSummary> {
  const owner = normalise(ownerAddress);
  const wallet = await ensureWalletRow(owner);

  const [{ data: profile }, { data: balances }, { data: transactions }] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("work_balance, work_staked, is_premium")
      .eq("address", owner)
      .maybeSingle(),
    supabaseAdmin
      .from("custodial_balances")
      .select("chain_id, token_symbol, amount")
      .eq("owner_address", owner),
    supabaseAdmin
      .from("custodial_transactions")
      .select("*")
      .eq("owner_address", owner)
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  const staked = Number(profile?.work_staked ?? 0);
  const isPremium = !!profile?.is_premium;

  return {
    depositAddress: wallet.deposit_address as string,
    label: (wallet.label as string | null) ?? null,
    imported: !!wallet.imported,
    workBalance: Number(profile?.work_balance ?? 0),
    workStaked: staked,
    isPremium,
    balances: (balances ?? []).map((b: any) => ({
      chain_id: b.chain_id,
      token_symbol: b.token_symbol,
      amount: Number(b.amount ?? 0),
    })),
    transactions: transactions ?? [],
    applyCost: computeApplyCost({ isPremium, staked }),
  };
}

async function creditBalance(owner: string, chainId: number, symbol: string, delta: number) {
  const { data } = await supabaseAdmin
    .from("custodial_balances")
    .select("id, amount")
    .eq("owner_address", owner)
    .eq("chain_id", chainId)
    .eq("token_symbol", symbol)
    .maybeSingle();

  const next = Number(data?.amount ?? 0) + delta;
  if (next < 0) throw new Error("Insufficient balance in your in-app wallet.");

  if (data) {
    await supabaseAdmin
      .from("custodial_balances")
      .update({ amount: next, updated_at: new Date().toISOString() })
      .eq("id", data.id);
  } else {
    await supabaseAdmin
      .from("custodial_balances")
      .insert({ owner_address: owner, chain_id: chainId, token_symbol: symbol, amount: next });
  }
  return next;
}

async function setWork(owner: string, delta: number) {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("address, work_balance")
    .eq("address", owner)
    .maybeSingle();
  const next = Number(data?.work_balance ?? 0) + delta;
  if (next < 0) throw new Error("Not enough WORK in your in-app wallet.");
  if (data) await supabaseAdmin.from("profiles").update({ work_balance: next }).eq("address", owner);
  else await supabaseAdmin.from("profiles").insert({ address: owner, work_balance: next });
  return next;
}

export async function recordDeposit(input: {
  wallet: string;
  chainId: number;
  tokenSymbol: string;
  amount: number;
  txHash: string;
}) {
  const owner = normalise(input.wallet);
  if (!isSupportedDeposit(input.chainId, input.tokenSymbol))
    throw new Error("Only settlement layer assets can be deposited.");
  if (!(input.amount > 0)) throw new Error("Enter a valid amount.");
  if (!/^0x[0-9a-fA-F]{64}$/.test(input.txHash)) throw new Error("Invalid transaction hash.");

  const { data: dupe } = await supabaseAdmin
    .from("custodial_transactions")
    .select("id")
    .eq("tx_hash", input.txHash)
    .maybeSingle();
  if (dupe) throw new Error("This transaction was already credited.");

  await ensureWalletRow(owner);
  await creditBalance(owner, input.chainId, input.tokenSymbol, input.amount);
  await supabaseAdmin.from("custodial_transactions").insert({
    owner_address: owner,
    kind: "deposit",
    chain_id: input.chainId,
    token_symbol: input.tokenSymbol,
    amount: input.amount,
    tx_hash: input.txHash,
    note: `Deposit of ${input.amount} ${input.tokenSymbol}`,
  });

  return getWallet(owner);
}

export async function buyWorkFromWallet(input: {
  wallet: string;
  chainId: number;
  tokenSymbol: string;
  amount: number;
}) {
  const owner = normalise(input.wallet);
  if (!isSupportedDeposit(input.chainId, input.tokenSymbol))
    throw new Error("Unsupported settlement asset.");
  if (!(input.amount > 0)) throw new Error("Enter a valid amount.");

  const workOut = quoteWork(input.amount);
  await creditBalance(owner, input.chainId, input.tokenSymbol, -input.amount);
  const balance = await setWork(owner, workOut - WALLET_GAS_WORK);

  await supabaseAdmin.from("custodial_transactions").insert([
    {
      owner_address: owner,
      kind: "buy_work",
      chain_id: input.chainId,
      token_symbol: input.tokenSymbol,
      amount: input.amount,
      work_delta: workOut,
      note: `Bought ${workOut.toFixed(2)} WORK`,
    },
    {
      owner_address: owner,
      kind: "gas",
      work_delta: -WALLET_GAS_WORK,
      note: "Network gas",
    },
  ]);

  return { balance, workOut, wallet: await getWallet(owner) };
}

export async function linkImportedWallet(input: { wallet: string; imported: string; label?: string }) {
  const owner = normalise(input.wallet);
  const imported = normalise(input.imported);
  await ensureWalletRow(owner);
  const { error } = await supabaseAdmin
    .from("custodial_wallets")
    .update({ deposit_address: imported, imported: true, label: input.label ?? "Imported wallet" })
    .eq("owner_address", owner);
  if (error) throw new Error(error.message);
  return getWallet(owner);
}

export async function applyToJobWithFee(input: {
  wallet: string;
  jobId: string;
  message: string;
  bidUsdc: number;
}) {
  const owner = normalise(input.wallet);
  if (!input.message.trim()) throw new Error("Write a proposal message.");
  if (!(input.bidUsdc >= 0)) throw new Error("Enter a valid bid.");

  const { data: types } = await supabaseAdmin
    .from("account_types")
    .select("account_type")
    .eq("address", owner);
  const isFreelancer = (types ?? []).some((t: any) => t.account_type === "freelancer");
  if (!isFreelancer) throw new Error("Only freelancer accounts can apply to jobs.");

  const { data: job } = await supabaseAdmin
    .from("jobs")
    .select("escrow_state, bond_usd, client_address")
    .eq("id", input.jobId)
    .maybeSingle();
  if (!job) throw new Error("This job no longer exists.");
  // §4.2 — a job cannot take applications until it is funded.
  if (job.escrow_state !== "funded")
    throw new Error("This job is not funded yet. Applications open once the client locks escrow.");

  const { data: existing } = await supabaseAdmin
    .from("proposals")
    .select("id")
    .eq("job_id", input.jobId)
    .eq("freelancer_address", owner)
    .maybeSingle();
  if (existing) throw new Error("You already applied to this job.");

  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance, work_staked, is_premium")
    .eq("address", owner)
    .maybeSingle();

  const cost = computeApplyCost({
    bondUsd: Number(job.bond_usd ?? 0.5),
    isPremium: !!profile?.is_premium,
    staked: Number(profile?.work_staked ?? 0),
  });

  if (Number(profile?.work_balance ?? 0) < cost.total)
    throw new Error(
      `You need ${cost.total} WORK to apply. Top up your in-app wallet or stake to reduce the bond.`,
    );

  await setWork(owner, -cost.total);

  const { data: proposal, error } = await supabaseAdmin
    .from("proposals")
    .insert({
      job_id: input.jobId,
      freelancer_address: owner,
      message: input.message.trim(),
      bid_usdc: input.bidUsdc,
      fee_work: cost.fee,
      fee_refundable: false,
      bond_usd: cost.bondUsd,
      bond_burned_work: cost.burned,
      bond_staker_work: cost.toStakers,
      bond_rebate_work: cost.rebate,
    })
    .select()
    .single();
  if (error) {
    await setWork(owner, cost.total);
    throw new Error(error.message);
  }

  await supabaseAdmin.from("custodial_transactions").insert([
    {
      owner_address: owner,
      kind: "application",
      work_delta: -cost.fee,
      note: `Application bond $${cost.bondUsd.toFixed(2)} — ${cost.burned.toFixed(2)} WORK burned, ${cost.toStakers.toFixed(2)} WORK to stakers (${cost.label})`,
    },
    { owner_address: owner, kind: "gas", work_delta: -cost.gas, note: "Metered network gas" },
  ]);

  // §7.8 WORK Refund — credit back the staker share of the burned half.
  if (cost.rebate > 0) {
    await setWork(owner, cost.rebate);
    await supabaseAdmin.from("custodial_transactions").insert({
      owner_address: owner,
      kind: "refund",
      work_delta: cost.rebate,
      note: "WORK Refund — staker share of the burned bond",
    });
  }

  return { proposal, cost };
}

export async function getApplyCost(wallet: string, jobId?: string) {
  const owner = normalise(wallet);
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance, work_staked, is_premium")
    .eq("address", owner)
    .maybeSingle();

  let bondUsd: number | undefined;
  let funded = true;
  if (jobId) {
    const { data: job } = await supabaseAdmin
      .from("jobs")
      .select("bond_usd, escrow_state")
      .eq("id", jobId)
      .maybeSingle();
    bondUsd = job ? Number(job.bond_usd ?? 0.5) : undefined;
    funded = job?.escrow_state === "funded";
  }

  return {
    ...computeApplyCost({
      bondUsd,
      isPremium: !!profile?.is_premium,
      staked: Number(profile?.work_staked ?? 0),
    }),
    funded,
    balance: Number(profile?.work_balance ?? 0),
  };
}

/**
 * §7.9 — free-mode job posting fee. Premium accounts post without the flat
 * listing fee; everyone pays metered gas.
 */
export async function chargePostingFee(wallet: string) {
  const owner = normalise(wallet);
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance, is_premium")
    .eq("address", owner)
    .maybeSingle();

  const isPremium = !!profile?.is_premium;
  const fee = isPremium ? 0 : POSTING_FEE_WORK;
  const total = fee + ESTIMATED_GAS_WORK;

  if (Number(profile?.work_balance ?? 0) < total)
    throw new Error(
      `You need ${total.toFixed(2)} WORK to publish this listing. Top up your in-app wallet.`,
    );

  await setWork(owner, -total);
  await supabaseAdmin.from("custodial_transactions").insert([
    {
      owner_address: owner,
      kind: "posting_fee",
      work_delta: -fee,
      note: isPremium ? "Premium listing — no posting fee" : "Job listing fee",
    },
    { owner_address: owner, kind: "gas", work_delta: -ESTIMATED_GAS_WORK, note: "Metered network gas" },
  ]);

  return { fee, gas: ESTIMATED_GAS_WORK, total, isPremium };
}

export async function refundPostingFee(wallet: string, amount: number) {
  const owner = normalise(wallet);
  if (amount <= 0) return;
  await setWork(owner, amount);
  await supabaseAdmin.from("custodial_transactions").insert({
    owner_address: owner,
    kind: "refund",
    work_delta: amount,
    note: "Listing failed — posting fee returned",
  });
}

export async function getPostingCost(wallet: string) {
  const owner = normalise(wallet);
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("work_balance, is_premium")
    .eq("address", owner)
    .maybeSingle();
  const isPremium = !!profile?.is_premium;
  const fee = isPremium ? 0 : POSTING_FEE_WORK;
  return {
    fee,
    gas: ESTIMATED_GAS_WORK,
    total: fee + ESTIMATED_GAS_WORK,
    isPremium,
    balance: Number(profile?.work_balance ?? 0),
  };
}
