import {
  setActiveWnsWallet,
  getActiveWnsWallet,
  getSavedWnsLabels,
  rememberWnsLabel,
  getPreferredWnsLabel,
  setPreferredWnsLabel,
  clearPreferredWnsLabel,
  fullName,
} from "../wns";

// Mock browser localStorage for Node.js test environment if not present
if (typeof window === "undefined" || !window.localStorage) {
  const store: Record<string, string> = {};
  (global as any).window = {
    localStorage: {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => { store[k] = String(v); },
      removeItem: (k: string) => { delete store[k]; },
      clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
    },
    dispatchEvent: () => true,
  };
}

export function runWnsWalletScopingTests() {
  console.log("Running WNS Two-Wallet Scoping & Isolation Test Suite...\n");
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`  ✓ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${testName}`);
      failed++;
    }
  }

  const walletA = "0x1111111111111111111111111111111111111111";
  const walletB = "0x2222222222222222222222222222222222222222";

  // Simulate legacy unscoped storage left in browser from old version
  window.localStorage.setItem("workchain.wns.names", JSON.stringify(["team"]));
  window.localStorage.setItem("workchain.wns.preferred", "team");

  // Step 1: Wallet A connects
  setActiveWnsWallet(walletA);
  assert(getActiveWnsWallet() === walletA.toLowerCase(), "Active wallet set to Wallet A");
  assert(window.localStorage.getItem("workchain.wns.names") === null, "Legacy unscoped saved names dropped");
  assert(window.localStorage.getItem("workchain.wns.preferred") === null, "Legacy unscoped preferred name dropped");

  // Step 2: Wallet A registers/saves "alice"
  rememberWnsLabel("alice", walletA);
  setPreferredWnsLabel("alice", walletA);

  assert(getPreferredWnsLabel(walletA) === "alice", "Wallet A preferred name is 'alice'");
  assert(getSavedWnsLabels(walletA).includes("alice"), "Wallet A saved labels includes 'alice'");

  // Step 3: Wallet B connects in the same browser
  setActiveWnsWallet(walletB);
  assert(getActiveWnsWallet() === walletB.toLowerCase(), "Active wallet switched to Wallet B");

  // CRITICAL: Wallet B must NOT inherit Wallet A's identity (the bug reported by user)
  const walletBPreferred = getPreferredWnsLabel(); // uses active wallet
  const walletBSaved = getSavedWnsLabels(); // uses active wallet
  assert(walletBPreferred === null, "Wallet B has NO preferred name (does not inherit 'alice' or 'team')");
  assert(walletBSaved.length === 0, "Wallet B has empty saved labels (does not inherit Wallet A's labels)");

  // Step 4: Wallet B registers its own name "bob"
  rememberWnsLabel("bob", walletB);
  setPreferredWnsLabel("bob", walletB);

  assert(getPreferredWnsLabel(walletB) === "bob", "Wallet B preferred name is 'bob'");
  assert(getSavedWnsLabels(walletB).includes("bob"), "Wallet B saved labels includes 'bob'");
  assert(!getSavedWnsLabels(walletB).includes("alice"), "Wallet B does not have 'alice'");

  // Step 5: Switch back to Wallet A
  setActiveWnsWallet(walletA);
  assert(getPreferredWnsLabel(walletA) === "alice", "Wallet A still has 'alice' as preferred name");
  assert(getSavedWnsLabels(walletA).includes("alice"), "Wallet A still has 'alice' in saved labels");
  assert(!getSavedWnsLabels(walletA).includes("bob"), "Wallet A does not have Wallet B's 'bob'");

  // Step 6: Clear preferred name for Wallet A
  clearPreferredWnsLabel(walletA);
  assert(getPreferredWnsLabel(walletA) === null, "Wallet A preferred name cleared successfully");
  assert(getPreferredWnsLabel(walletB) === "bob", "Wallet B preferred name remains intact as 'bob'");

  console.log(`\nTest Results: ${passed} Passed, ${failed} Failed\n`);
  return { passed, failed };
}

if (typeof process !== "undefined" && process.argv[1]?.includes("wns-wallet-scoping.test")) {
  runWnsWalletScopingTests();
}
