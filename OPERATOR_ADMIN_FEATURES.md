# WorkChain Operator Admin Features
**Date**: August 23, 2026
**Source**: Codex/2026-08-19/ca/outputs/Workchain-Operator-Handoff.md

## 📋 Required Admin Features (Based on Operator Handoff)

### ✅ Already Implemented in Unified Admin Dashboard

#### 1. WNS Management
- ✅ Contract information display (address, chain ID, RPC)
- ✅ Update pricing interface (Price Per Year in WORK)
- ✅ Registry statistics placeholders
- **Contract Address**: `0x7FB890779965F0131c31691060010A92492EC918`
- **Current Price**: `1 WORK/year`
- **Owner**: `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`

#### 2. Faucet Control
- ✅ Contract information display
- ✅ Update drip amount (currently `0.1 WORK`)
- ✅ Update cooldown period (currently `86,400 seconds` = 24 hours)
- ✅ Pause/Resume functionality
- ✅ Direct on-chain transaction integration
- **Contract Address**: `0x31f0098b91C0BcE03c2E34F85470192982118807`
- **Reserve**: `10,000 WORK` (100,000 claims)
- **Owner**: `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`

#### 3. Chain Status Monitoring
- ✅ Chain ID display (`1114`)
- ✅ Network name (Workchain Testnet)
- ✅ RPC URL display (`https://rpc.workchain.website`)
- ✅ Native token (WORK)
- 🔄 Block height monitoring (needs API integration)
- 🔄 Gas price tracking (needs API integration)
- 🔄 TPS monitoring (needs API integration)

---

### 🚨 Critical Features Needed (From Operator Handoff)

Based on the Workchain Operator Handoff document, these features should be added to the admin dashboard:

#### 4. L2 Infrastructure Monitoring ⚠️ HIGH PRIORITY

**Component Health Dashboard**:
- [ ] **op-geth** (execution client) status
  - Running status
  - Data path: `/var/oled/workchain/data/op-geth-data`
  - Storage usage monitoring
  - Container restart count
  - Latest block number
  - Sync status

- [ ] **op-node** (rollup node) status
  - Running status
  - Sequencer enabled status
  - Unsafe/Safe/Finalized L2 head tracking
  - L1 follow status
  - Block lag alerts (>60 seconds = alert)

- [ ] **op-batcher** status
  - Running status
  - L1 balance monitoring (`0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`)
  - Submitted transaction count
  - Last batch submission time
  - Failed transaction alerts

- [ ] **op-proposer** status
  - Running status
  - L1 balance monitoring
  - Proposal submission count
  - Last proposal time
  - Failed submission alerts

- [ ] **op-challenger** status
  - Running/Stopped status
  - Configuration status
  - Cannon prestate compatibility check

#### 5. L1 Contract Monitoring ⚠️ HIGH PRIORITY

**Sepolia L1 Contracts**:
```
SystemConfig: 0xd2d32c8c88e1bc7307df164b5a9f6ca19fde4282
OptimismPortal: 0x5a301bfd8cb368dd303a2f2f939e891b0dbda949
L1StandardBridge: 0xbcf8ff6563fbc851c96ad7aa5570151de8bf898a
L1CrossDomainMessenger: 0xce9049088b3dff3b2ab5b2ed19d0e6f1b67d8dae
DisputeGameFactory: 0x699dd853f862f4dc9aaf9a57f1b38844bba5dfa1
L1 WORK ERC-20: 0x7FB890779965F0131c31691060010A92492EC918
```

**Monitoring Needed**:
- [ ] Contract verification status
- [ ] Custom Gas Token enabled check (`SystemConfig.isCustomGasToken()`)
- [ ] Bridge balance monitoring
- [ ] Dispute game status
- [ ] L1 transaction submission rates

#### 6. Storage & Disk Monitoring ⚠️ HIGH PRIORITY

**Current State** (from handoff):
- Root volume `/`: 4.8 GB free (84% used) - **CRITICAL**
- Active state volume `/var/oled`: 12 GB free (22% used)
- Docker storage: `/var/oled/docker`

**Alerts Needed**:
- [ ] Root filesystem ≥80% used → **WARNING**
- [ ] Execution data volume ≥70% → **WARNING**
- [ ] Geth data path storage monitoring
- [ ] Automated cleanup recommendations
- [ ] Backup status tracking

#### 7. Operator Key & Balance Monitoring ⚠️ HIGH PRIORITY

**Current Controller/Admin**: `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`

**Balance Monitoring**:
- [ ] L1 Sepolia ETH balance (for batcher/proposer gas)
  - Current: `0.014099225502290700 Sepolia ETH`
  - Required for batcher: `≥0.05 ETH` (with headroom)
  - **ALERT**: Balance below threshold
- [ ] L2 native WORK balance
  - Current: `99,999,999,999.999999792240554014 WORK`
  - Genesis allocation: `100,000,000,000 WORK`
- [ ] NativeAssetLiquidity status
  - Address: `0x4200000000000000000000000000000000000029`
  - Should be: **EMPTY** (after admin mint)

**Key Separation Status**:
- [ ] Alert: All roles using same key (testnet only)
- [ ] Recommendation: Separate keys needed for mainnet:
  - Sequencer key
  - Batcher key
  - Proposer key
  - Challenger key
  - WNS operator key
  - Admin multisig (Safe)

#### 8. L1 RPC Provider Health ⚠️ HIGH PRIORITY

**Current Issue** (from handoff):
- PublicNode Sepolia RPC has frequent failures
- "block not found" errors
- "0 receipts but expected ..." errors
- **Causes sequencing stalls**

**Monitoring Needed**:
- [ ] L1 execution RPC endpoint health
  - Primary endpoint status
  - Failover endpoint status
  - Receipt fetch success rate
  - Response time tracking
- [ ] L1 beacon API health
  - Primary endpoint status
  - Failover endpoint status
  - Beacon data availability
- [ ] RPC error rate alerts (>5% failure = critical)
- [ ] Endpoint recommendation: Replace PublicNode with paid reliable service

#### 9. Backup & Recovery Status 📦

**Current Backup System**:
- Daily R2 configuration backup enabled
- Systemd timer: `workchain-backup.timer`
- Service: `workchain-backup.service`
- Destination: Cloudflare R2 bucket `workchain`

**Monitoring Needed**:
- [ ] Last successful backup timestamp
- [ ] Backup service health status
- [ ] R2 bucket connectivity
- [ ] Backup size tracking
- [ ] Restore test status (last successful restore)

**Files Being Backed Up**:
```
/home/opc/workchain/workchain-cgt-100b/intent.toml
/home/opc/workchain/workchain-cgt-100b/state.json
/home/opc/workchain/workchain-cgt-100b/superchain.json
/home/opc/workchain/workchain-cgt-100b/implementations.json
/home/opc/workchain/workchain-cgt-100b/genesis.json
/home/opc/workchain/workchain-cgt-100b/rollup.json
/var/oled/workchain/docker-compose.yml
```

**Missing from Backups**:
- [ ] Active Geth state (`/var/oled/workchain/data/op-geth-data`)
  - Requires stopped-node snapshot
  - Needs tested restore procedure

#### 10. Public RPC Security & Rate Limiting 🔒

**Current Setup**:
- Public RPC: `https://rpc.workchain.website`
- Origin: Geth HTTP/WS bound to `127.0.0.1`
- Ingress: Cloudflare Tunnel (4 healthy connections)
- Engine API: Internal Docker network only (**MUST NEVER BE PUBLIC**)

**Required Before Mainnet**:
- [ ] HTTPS with TLS certificate
- [ ] Authentication for privileged methods
- [ ] Rate limiting per IP/wallet
- [ ] DDoS protection
- [ ] Request size limits
- [ ] Method restrictions (disable unsafe methods)
- [ ] Connection logs and analytics
- [ ] Separate authenticated operator endpoint

**Critical Security**:
- ⚠️ **NEVER EXPOSE PORT 8551** (Engine API)
- ⚠️ Engine API must be Docker-internal only
- ⚠️ No public bind for Engine API

#### 11. Alert Configuration System 🚨

**Required Alerts**:
1. **L2 Block Production**:
   - Block timestamp >60 seconds old → CRITICAL
   - No new blocks in 5 minutes → CRITICAL
   
2. **Sequencer Health**:
   - Unsafe-to-safe L2 gap grows unexpectedly → WARNING
   - Finalized head lag >1 hour → WARNING
   
3. **Operator Balances**:
   - Batcher L1 ETH balance <0.05 ETH → CRITICAL
   - Proposer L1 ETH balance <0.05 ETH → CRITICAL
   - Admin L2 WORK balance <1000 WORK → WARNING
   
4. **Container Health**:
   - op-geth exits → CRITICAL
   - op-node exits → CRITICAL
   - op-batcher exits → CRITICAL
   - op-proposer exits → CRITICAL
   - Any container restart → WARNING
   
5. **Storage**:
   - Root filesystem ≥80% → WARNING
   - Root filesystem ≥90% → CRITICAL
   - Data volume ≥70% → WARNING
   - Data volume ≥85% → CRITICAL
   
6. **L1 Dependencies**:
   - L1 receipt fetch failures >5% → WARNING
   - L1 blob requests fail → CRITICAL
   - L1 beacon requests fail → WARNING
   - L1 RPC timeout rate >10% → WARNING

#### 12. CGT (Custom Gas Token) Economics Dashboard 💰

**Current State**:
- Total genesis supply: `100,000,000,000 WORK`
- L1 ERC-20 supply: `100,000,000 WORK` (Sepolia)
- **Ratio mismatch**: 1000:1 (L2:L1)

**Monitoring Needed**:
- [ ] L1 WORK ERC-20 total supply
- [ ] L2 native WORK circulating supply
- [ ] NativeAssetLiquidity balance (should be 0)
- [ ] Admin/Controller balance
- [ ] WNS treasury balance
- [ ] Faucet reserve balance
- [ ] Bridge collateral status (when deployed)

**Economics Alert**:
- ⚠️ **NOT MAINNET-READY**: L2 supply (100B) vs L1 collateral (100M)
- ⚠️ Cannot represent L2 as 1:1 redeemable until bridge deployed
- ⚠️ Requires audited bridge with proper collateralization

---

## 🛠️ Implementation Priority

### P0 - Critical for User Safety (Do Before Public Access)
1. ✅ Faucet control (DONE)
2. ✅ WNS management (DONE)
3. ⚠️ L2 component health monitoring (op-geth, op-node, batcher, proposer)
4. ⚠️ Operator balance monitoring with alerts
5. ⚠️ Storage/disk monitoring with alerts
6. ⚠️ L1 RPC health monitoring

### P1 - Required Before Mainnet
7. ⚠️ Public RPC security (rate limiting, TLS, DDoS protection)
8. ⚠️ Key separation tracking
9. ⚠️ Backup status monitoring
10. ⚠️ Alert configuration system
11. ⚠️ CGT economics dashboard
12. ⚠️ L1 contract monitoring

### P2 - Operational Excellence
13. Container logs viewer
14. Historical metrics and charts
15. Incident runbook integration
16. Automated recovery actions
17. Performance analytics
18. Cost tracking (L1 gas costs)

---

## 📊 Recommended Admin Dashboard Tabs

### Current Tabs (✅ Implemented):
1. ✅ Overview - Platform stats
2. ✅ WNS Management - Name service controls
3. ✅ Faucet Control - Token distribution
4. ✅ Chain Status - Network info
5. ✅ Marketplace - Jobs & proposals
6. ✅ Appeals - Disputes
7. ✅ Users - User management

### Additional Tabs Needed (based on operator handoff):
8. **L2 Infrastructure** ⚠️ HIGH PRIORITY
   - Component health (geth, node, batcher, proposer, challenger)
   - Container status and logs
   - Storage monitoring
   - Restart history

9. **Operator Balances** ⚠️ HIGH PRIORITY
   - L1 ETH balances for all operators
   - L2 WORK balances
   - Low balance alerts
   - Top-up recommendations

10. **L1 Dependencies** ⚠️ HIGH PRIORITY
    - L1 RPC health (execution + beacon)
    - L1 contract status
    - Bridge monitoring (when deployed)
    - L1 transaction success rates

11. **Alerts & Monitoring**
    - Active alerts
    - Alert history
    - Alert configuration
    - Notification settings (email, Discord, Slack)

12. **Backups & Recovery**
    - Backup status
    - Last successful backup
    - Restore test status
    - Backup size trends

13. **Economics & Treasury**
    - CGT supply tracking
    - Treasury balances
    - WNS revenue
    - Faucet distribution stats
    - Bridge collateral (when deployed)

---

## 🔑 Key Security Reminders

From the operator handoff:

1. **NEVER EXPOSE ENGINE API (port 8551)**
   - Must be Docker-internal only
   - Public exposure = security disaster

2. **Separate Keys for Mainnet**
   - Current: All roles use `0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`
   - Required: Separate hot keys + multisig Safe for admin

3. **Backup Private Keys Separately**
   - Do NOT include keys in automated backups
   - Use secure key management (HSM/secret manager)

4. **Test Restores Regularly**
   - Backup without tested restore = no backup
   - Document restore procedure

5. **Monitor L1 Dependencies**
   - PublicNode Sepolia has caused production issues
   - Use paid reliable RPC with failover

---

## 📝 Implementation Checklist

### Immediate (This Week):
- [ ] Add L2 Infrastructure tab with component health
- [ ] Add Operator Balances tab with alerts
- [ ] Add Storage monitoring to Chain Status tab
- [ ] Implement L1 ETH balance checks with alerts
- [ ] Add "Fund Operator" button (sends to 0x8Df...)

### Short Term (Next 2 Weeks):
- [ ] Add L1 Dependencies monitoring tab
- [ ] Implement RPC health checks
- [ ] Add Backup status to admin panel
- [ ] Create Alert configuration interface
- [ ] Add CGT economics dashboard

### Medium Term (Next Month):
- [ ] Build comprehensive alerting system
- [ ] Add historical metrics and charts
- [ ] Create incident runbook section
- [ ] Implement automated recovery actions
- [ ] Add performance analytics

---

## 🎯 Success Criteria

Admin dashboard is **production-ready** when:

1. ✅ All L2 components monitored in real-time
2. ✅ Operator balances tracked with low-balance alerts
3. ✅ Storage usage monitored with thresholds
4. ✅ L1 RPC health checked continuously
5. ✅ Backup status visible and current
6. ✅ Alert system operational with notifications
7. ✅ CGT economics tracked and visualized
8. ✅ Public RPC has rate limiting and security
9. ✅ Key separation status clearly shown
10. ✅ Incident runbooks accessible from dashboard

---

## 📚 Reference Documentation

- **Operator Handoff**: `Codex/2026-08-19/ca/outputs/Workchain-Operator-Handoff.md`
- **Runtime Inventory**: `Codex/2026-08-19/ca/outputs/Workchain-Runtime-Inventory.md`
- **Chain Parameters**: `docs/CHAIN-PARAMETERS.md`
- **L2 Deployment**: `docs/L2-DEPLOYMENT.md`
- **UI Integration**: `Codex/2026-08-19/ca/outputs/ui-integration/README.md`

---

## ✨ Summary

The admin dashboard currently has **WNS and Faucet management working perfectly**. The operator handoff document reveals that **critical L2 infrastructure monitoring** is missing and urgently needed.

**High Priority Additions**:
1. L2 component health monitoring (op-geth, op-node, batcher, proposer)
2. Operator balance tracking with alerts
3. Storage/disk monitoring
4. L1 RPC health checks
5. Backup status display

These features are essential for **safe public operation** of the Workchain L2 network and should be implemented before accepting external users.
