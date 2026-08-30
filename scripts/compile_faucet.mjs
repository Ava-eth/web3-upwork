import fs from "fs";
import path from "path";
import solc from "solc";

const sourcePath = "C:\\Users\\Avalo\\Downloads\\work chain\\web3-upwork\\Codex\\2026-08-19\\ca\\outputs\\faucet\\src\\WorkchainFaucet.sol";
const sourceCode = fs.readFileSync(sourcePath, "utf8");

const input = {
  language: "Solidity",
  sources: {
    "WorkchainFaucet.sol": {
      content: sourceCode,
    },
  },
  settings: {
    optimizer: {
      enabled: true,
      runs: 200,
    },
    evmVersion: "shanghai",
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode", "evm.deployedBytecode"],
      },
    },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));

if (output.errors) {
  for (const err of output.errors) {
    console.error(err.formattedMessage);
  }
}

const contract = output.contracts["WorkchainFaucet.sol"]["WorkchainFaucet"];
const bytecode = "0x" + contract.evm.bytecode.object;
const deployedBytecode = "0x" + contract.evm.deployedBytecode.object;
const abi = contract.abi;

console.log("Compiled successfully with evmVersion = shanghai!");
console.log("Bytecode length:", bytecode.length);
console.log("Deployed Bytecode length:", deployedBytecode.length);

// Check if deployedBytecode contains 0x5e (mcopy), 0x5c (tload), 0x5d (tstore)
const hex = deployedBytecode.slice(2);
const bytes = [];
for (let i = 0; i < hex.length; i += 2) {
  bytes.push(hex.substr(i, 2));
}

console.log("Deployed Bytecode contains 0x5e (mcopy):", bytes.includes("5e"));
console.log("Deployed Bytecode contains 0x5c (tload):", bytes.includes("5c"));
console.log("Deployed Bytecode contains 0x5d (tstore):", bytes.includes("5d"));

fs.writeFileSync(
  "C:\\Users\\Avalo\\.gemini\\antigravity-ide\\scratch\\CompiledWorkchainFaucet.json",
  JSON.stringify({ abi, bytecode, deployedBytecode }, null, 2)
);
console.log("Saved artifact to CompiledWorkchainFaucet.json");
