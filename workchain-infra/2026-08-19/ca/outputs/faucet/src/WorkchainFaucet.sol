// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract WorkchainFaucet {
    error Unauthorized();
    error InvalidAddress();
    error InvalidAmount();
    error FaucetIsPaused();
    error ClaimTooSoon(uint256 availableAt);
    error InsufficientFaucetBalance();
    error TransferFailed();
    error ReentrantCall();

    uint256 public constant DEFAULT_DRIP_AMOUNT = 0.1 ether;
    uint256 public constant DEFAULT_COOLDOWN = 1 days;

    address public owner;
    uint256 public dripAmount;
    uint256 public cooldown;
    bool public paused;
    uint256 private unlocked = 1;

    mapping(address account => uint256 timestamp) public lastClaimAt;

    event Claimed(address indexed account, uint256 amount, uint256 nextClaimAt);
    event Funded(address indexed sender, uint256 amount);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event FaucetPaused(bool paused);
    event DripAmountUpdated(uint256 amount);
    event CooldownUpdated(uint256 cooldown);
    event Withdrawn(address indexed recipient, uint256 amount);

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert InvalidAddress();

        owner = initialOwner;
        dripAmount = DEFAULT_DRIP_AMOUNT;
        cooldown = DEFAULT_COOLDOWN;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    receive() external payable {
        emit Funded(msg.sender, msg.value);
    }

    function claim() external nonReentrant {
        _claim(msg.sender);
    }

    function claimTo(address recipient) external nonReentrant {
        if (recipient == address(0)) revert InvalidAddress();
        _claim(recipient);
    }

    function _claim(address recipient) private {
        if (paused) revert FaucetIsPaused();

        uint256 availableAt = nextClaimAt(recipient);
        if (availableAt != 0 && block.timestamp < availableAt) revert ClaimTooSoon(availableAt);
        if (address(this).balance < dripAmount) revert InsufficientFaucetBalance();

        lastClaimAt[recipient] = block.timestamp;
        (bool sent,) = payable(recipient).call{value: dripAmount}("");
        if (!sent) revert TransferFailed();

        emit Claimed(recipient, dripAmount, block.timestamp + cooldown);
    }

    function nextClaimAt(address account) public view returns (uint256) {
        uint256 lastClaim = lastClaimAt[account];
        return lastClaim == 0 ? 0 : lastClaim + cooldown;
    }

    function setPaused(bool shouldPause) external onlyOwner {
        paused = shouldPause;
        emit FaucetPaused(shouldPause);
    }

    function setDripAmount(uint256 newDripAmount) external onlyOwner {
        if (newDripAmount == 0) revert InvalidAmount();
        dripAmount = newDripAmount;
        emit DripAmountUpdated(newDripAmount);
    }

    function setCooldown(uint256 newCooldown) external onlyOwner {
        if (newCooldown == 0) revert InvalidAmount();
        cooldown = newCooldown;
        emit CooldownUpdated(newCooldown);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert InvalidAddress();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function withdraw(address payable recipient, uint256 amount) external onlyOwner nonReentrant {
        if (recipient == address(0)) revert InvalidAddress();
        if (amount > address(this).balance) revert InsufficientFaucetBalance();

        (bool sent,) = recipient.call{value: amount}("");
        if (!sent) revert TransferFailed();
        emit Withdrawn(recipient, amount);
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    modifier nonReentrant() {
        if (unlocked != 1) revert ReentrantCall();
        unlocked = 2;
        _;
        unlocked = 1;
    }
}
