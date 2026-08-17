import { createClient } from "@supabase/supabase-js";
import { applyToJobWithFee, getApplyCost } from "../src/lib/wallet.server";

const url = process.env.SUPABASE_URL!, key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const db = createClient(url, key, { auth: { persistSession: false } });
const addr = "0x00000000000000000000000000000000000b1d01";
const job = "252b0867-fd33-467d-aa4b-a9389a2c07d7";

await db.from("profiles").upsert({ address: addr, work_balance: 50, work_staked: 0, is_premium: false });
await db.from("account_types").upsert({ address: addr, account_type: "freelancer" });
await db.from("proposals").delete().eq("freelancer_address", addr);
await db.from("custodial_transactions").delete().eq("owner_address", addr);

const before = await getApplyCost(addr);
console.log("cost/balance before:", before);
const res = await applyToJobWithFee({ wallet: addr, jobId: job, message: "Test bid", bidUsdc: 1000 });
console.log("charged:", res.cost);
const after = await getApplyCost(addr);
console.log("balance after:", after.balance);
const { data: tx } = await db.from("custodial_transactions").select("kind, work_delta").eq("owner_address", addr);
console.log("ledger:", tx);

// cleanup
await db.from("proposals").delete().eq("freelancer_address", addr);
await db.from("custodial_transactions").delete().eq("owner_address", addr);
await db.from("account_types").delete().eq("address", addr);
await db.from("profiles").delete().eq("address", addr);
