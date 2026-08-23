# Work Name Service (WNS)

This package contains the testnet MVP registry for second-level `.work` names.

## Contract behavior

- `register("alice", recipient, duration)` registers `alice.work`.
- Names are keyed by `keccak256(bytes(label))`; clients must canonicalize labels before submitting them.
- Registrations expire, can be renewed, and can have a resolver address.
- Registration fees are paid in native WORK and withdrawn only to the configured treasury.

## Current testnet status

The registry is deployed on Workchain (`chainId` `1114`) at
`0x7FB890779965F0131c31691060010A92492EC918`. The owner and treasury are
`0x8Df0934c360A534f720f9A1dbE2Cae780c05B432`; the initial price is `1 WORK`
per year. Deployment transaction:
`0x4fe4a4960cfaff6f1637f1cf3e4db9d5fc15c2484053456b5072dddfc1e1a28e`.

Do not deploy this MVP to mainnet without an independent audit, a standard
resolver design, label normalization, premium/reserved-name policy, and Safe
ownership.
