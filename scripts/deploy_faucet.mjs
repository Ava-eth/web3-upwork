import fs from "fs";
import { createWalletClient, createPublicClient, http, parseEther, formatEther, encodeDeployData } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { defineChain } from "viem";
import solc from "solc";

const workchain = defineChain({
  id: 1114,
  name: "Workchain Testnet",
  nativeCurrency: { name: "WORK", symbol: "WORK", decimals: 18 },
  rpcUrls: { default: { http: ["https://rpc.workchain.website"] } },
});

async function main() {
  console.log("=== 1. Compiling WorkchainFaucet (Shanghai EVM) ===");
  const sourcePath = "C:\\Users\\Avalo\\Downloads\\work chain\\web3-upwork\\Codex\\2026-08-19\\ca\\outputs\\faucet\\src\\WorkchainFaucet.sol";
  const sourceCode = fs.readFileSync(sourcePath, "utf8");

  const input = {
    language: "Solidity",
    sources: { "WorkchainFaucet.sol": { content: sourceCode } },
    settings: {
      optimizer: { enabled: true, runs: 200 },
      evmVersion: "shanghai",
      outputSelection: { "*": { "*": ["abi", "evm.bytecode", "evm.deployedBytecode"] } },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));
  if (output.errors) {
    for (const err of output.errors) {
      if (err.severity === "error") throw new Error(err.formattedMessage);
      console.warn(err.formattedMessage);
    }
  }

  const contract = output.contracts["WorkchainFaucet.sol"]["WorkchainFaucet"];
  const bytecode = ("0x" + contract.evm.bytecode.object);
  const abi = contract.abi;

  console.log("=== 2. Setting Up Deployer Account ===");
  const keyPath = "C:\\Users\\Avalo\\Downloads\\sepolia-deployer.key";
  const rawKey = fs.readFileSync(keyPath, "utf8").trim();
  const formattedKey = (rawKey.startsWith("0x") ? rawKey : "0x" + rawKey);
  const account = privateKeyToAccount(formattedKey);
  console.log("Deployer Address:", account.address);

  const publicClient = createPublicClient({
    chain: workchain,
    transport: http("https://rpc.workchain.website"),
  });

  const walletClient = createWalletClient({
    account,
    chain: workchain,
    transport: http("https://rpc.workchain.website"),
  });

  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`Deployer Balance: ${formatEther(balance)} WORK`);

  console.log("=== 3. Deploying WorkchainFaucet ===");
  const deployData = encodeDeployData({
    abi,
    bytecode,
    args: [account.address],
  });

  const deployHash = await walletClient.sendTransaction({
    data: deployData,
  });
  console.log("Deploy transaction submitted! Hash:", deployHash);

  console.log("Waiting for receipt...");
  const receipt = await publicClient.waitForTransactionReceipt({ hash: deployHash });
  const newFaucetAddress = receipt.contractAddress;
  console.log(`✅ Faucet deployed successfully at: ${newFaucetAddress} (Status: ${receipt.status})`);

  if (!newFaucetAddress) {
    throw new Error("No contract address in receipt!");
  }

  console.log("=== 4. Testing Contract Reads ===");
  const [dripAmount, cooldown, paused, owner] = await Promise.all([
    publicClient.readContract({ address: newFaucetAddress, abi, functionName: "dripAmount" }),
    publicClient.readContract({ address: newFaucetAddress, abi, functionName: "cooldown" }),
    publicClient.readContract({ address: newFaucetAddress, abi, functionName: "paused" }),
    publicClient.readContract({ address: newFaucetAddress, abi, functionName: "owner" }),
  ]);
  console.log(`Contract Reads Verified!`);
  console.log(`  - Drip Amount: ${formatEther(dripAmount)} WORK`);
  console.log(`  - Cooldown: ${cooldown} seconds (${Number(cooldown) / 3600} hours)`);
  console.log(`  - Paused: ${paused}`);
  console.log(`  - Owner: ${owner}`);

  console.log("=== 5. Funding New Faucet with 10,000 WORK ===");
  const fundAmount = parseEther("10000");
  const fundHash = await walletClient.sendTransaction({
    to: newFaucetAddress,
    value: fundAmount,
  });
  console.log("Funding transaction submitted! Hash:", fundHash);
  await publicClient.waitForTransactionReceipt({ hash: fundHash });

  const faucetBalance = await publicClient.getBalance({ address: newFaucetAddress });
  console.log(`✅ Faucet funded! Current Balance: ${formatEther(faucetBalance)} WORK`);

  console.log("=== 6. Testing claimTo Functionality ===");
  const testRecipient = "0x000000000000000000000000000000000000dEaD";
  const testRecipBalBefore = await publicClient.getBalance({ address: testRecipient });
  console.log(`Recipient (${testRecipient}) balance before claim: ${formatEther(testRecipBalBefore)} WORK`);

  const claimHash = await walletClient.writeContract({
    address: newFaucetAddress,
    abi,
    functionName: "claimTo",
    args: [testRecipient],
  });
  console.log("claimTo transaction submitted! Hash:", claimHash);
  await publicClient.waitForTransactionReceipt({ hash: claimHash });

  const testRecipBalAfter = await publicClient.getBalance({ address: testRecipient });
  console.log(`✅ Recipient balance after claim: ${formatEther(testRecipBalAfter)} WORK (Credited ${formatEther(testRecipBalAfter - testRecipBalBefore)} WORK)`);

  const nextClaim = await publicClient.readContract({
    address: newFaucetAddress,
    abi,
    functionName: "nextClaimAt",
    args: [testRecipient],
  });
  console.log(`Recipient next claim at timestamp: ${nextClaim} (in ${Number(nextClaim) - Math.floor(Date.now() / 1000)}s)`);

  console.log("\n==========================================");
  console.log(`NEW FAUCET CONTRACT ADDRESS: ${newFaucetAddress}`);
  console.log("==========================================");

  fs.writeFileSync(
    "C:\\Users\\Avalo\\.gemini\\antigravity-ide\\scratch\\deployed_faucet.json",
    JSON.stringify({ address: newFaucetAddress, abi, deployHash, fundHash }, null, 2)
  );
}

main().catch(console.error);
