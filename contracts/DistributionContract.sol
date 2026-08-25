// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title DistributionContract (DC)
 * @notice Manages native CGT (native WORK gas token) reward pools for ChainHub campaigns,
 * test bridge allocations, and user incentive claims on WorkChain.
 */
contract DistributionContract {
    address public owner;
    bool public paused;

    struct CampaignPool {
        uint256 allocated;
        uint256 claimed;
        bool active;
    }

    mapping(uint256 => CampaignPool) public campaignPools;
    mapping(bytes32 => bool) public processedClaims;

    event PoolFunded(uint256 indexed campaignId, uint256 amount);
    event RewardClaimed(uint256 indexed campaignId, address indexed participant, uint256 amount, bytes32 claimId);
    event FundsWithdrawn(address indexed owner, uint256 amount);
    event PausedStateChanged(bool isPaused);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract paused");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    receive() external payable {
        // Direct native CGT deposit to DC balance
    }

    function fundPool(uint256 campaignId) external payable onlyOwner {
        require(msg.value > 0, "Amount must be > 0");
        CampaignPool storage pool = campaignPools[campaignId];
        pool.allocated += msg.value;
        pool.active = true;

        emit PoolFunded(campaignId, msg.value);
    }

    function claimReward(
        uint256 campaignId,
        uint256 amount,
        bytes32 nonce,
        bytes memory signature
    ) external whenNotPaused {
        require(amount > 0, "Claim amount > 0");
        bytes32 claimId = keccak256(abi.encodePacked(campaignId, msg.sender, amount, nonce, block.chainid));
        require(!processedClaims[claimId], "Claim already processed");

        // Verify authorization signature from admin owner
        bytes32 messageHash = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", claimId));
        address signer = recoverSigner(messageHash, signature);
        require(signer == owner, "Invalid authorization signature");

        CampaignPool storage pool = campaignPools[campaignId];
        require(pool.active, "Campaign inactive");
        require(pool.claimed + amount <= pool.allocated, "Insufficient campaign pool funds");
        require(address(this).balance >= amount, "Insufficient DC contract CGT balance");

        processedClaims[claimId] = true;
        pool.claimed += amount;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "CGT transfer failed");

        emit RewardClaimed(campaignId, msg.sender, amount, claimId);
    }

    function withdrawFunds(uint256 amount) external onlyOwner {
        require(amount <= address(this).balance, "Insufficient balance");
        (bool success, ) = payable(owner).call{value: amount}("");
        require(success, "Withdraw failed");

        emit FundsWithdrawn(owner, amount);
    }

    function setPaused(bool _paused) external onlyOwner {
        paused = _paused;
        emit PausedStateChanged(_paused);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid owner");
        owner = newOwner;
    }

    function recoverSigner(bytes32 ethSignedMessageHash, bytes memory sig) internal pure returns (address) {
        (bytes32 r, bytes32 s, uint8 v) = splitSignature(sig);
        return ecrecover(ethSignedMessageHash, v, r, s);
    }

    function splitSignature(bytes memory sig) internal pure returns (bytes32 r, bytes32 s, uint8 v) {
        require(sig.length == 65, "Invalid signature length");
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
    }
}
