// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {WorkNameService} from "../src/WorkNameService.sol";

contract DeployWorkNameService {
    function deploy(address owner, address treasury, uint256 pricePerYear) external returns (WorkNameService) {
        return new WorkNameService(owner, treasury, pricePerYear);
    }
}
