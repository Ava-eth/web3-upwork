import { getFaucetInfo, FAUCET_ADDRESS } from "./src/lib/faucet.js";
import { formatEther, createPublicClient, http } from "viem";
import { workchain } from "./src/lib/l2-chain.js";
import { claimFaucet } from "./src/lib/faucet.server.js";

async function verify() {
  console.log("=== VERIFYING FAUCET END-TO-END ===");
  console.log("Faucet Address:", FAUCET_ADDRESS);

  const publicClient = createPublicClient({
    chain: workchain,
    transport: http(workchain.rpcUrls.default.http[0]),
  });

  const faucetBal = await publicClient.getBalance({ address: FAUCET_ADDRESS });
  console.log(`Faucet Balance on Workchain: ${formatEther(faucetBal)} WORK`);

  const testAddress = "0x1234567890123456789012345678901234567890";
  const info = await getFaucetInfo(testAddress);
  console.log("getFaucetInfo Result:");
  console.log("  - Drip Amount:", formatEther(info.dripAmount), "WORK");
  console.log("  - Cooldown:", Number(info.cooldown), "seconds");
  console.log("  - Paused:", info.paused);
  console.log("  - Eligible:", info.eligible);
  console.log("  - Next Claim At:", info.nextClaimAt.toString());

  console.log("\n=== TESTING GASLESS RELAYED CLAIM ===");
  const testClaimer = "0xa11ce00000000000000000000000000000000001";
  const beforeBal = await publicClient.getBalance({ address: testClaimer });
  console.log(`Claimer (${testClaimer}) balance before: ${formatEther(beforeBal)} WORK`);

  const claimRes = await claimFaucet(testClaimer, "127.0.0.1");
  console.log("claimFaucet server result:", claimRes);

  const afterBal = await publicClient.getBalance({ address: testClaimer });
  console.log(`Claimer (${testClaimer}) balance after: ${formatEther(afterBal)} WORK`);
  console.log(`Difference credited: ${formatEther(afterBal - beforeBal)} WORK`);

  if (afterBal > beforeBal) {
    console.log("\n🎉 ALL TESTS PASSED! Faucet is live, operational, and crediting test WORK tokens on-chain!");
  } else {
    console.error("\n❌ Claim verification failed: tokens were not credited.");
  }
}

verify().catch(console.error);
