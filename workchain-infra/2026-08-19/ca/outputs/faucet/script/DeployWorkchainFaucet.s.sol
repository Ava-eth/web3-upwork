// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {WorkchainFaucet} from "../src/WorkchainFaucet.sol";

contract DeployWorkchainFaucet {
    function deploy(address owner) external returns (WorkchainFaucet) {
        return new WorkchainFaucet(owner);
    }
}
