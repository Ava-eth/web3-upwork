// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SimpleEscrow
 * @dev Basic escrow contract for WORK CHAIN platform
 * Handles milestone-based payments with dispute mechanism
 * VERSION 1.0 - Designed to be upgradeable to full three-layer system
 */
contract SimpleEscrow is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    // ============================================
    // STATE VARIABLES
    // ============================================

    uint256 public platformFeePercent = 250; // 2.5% = 250 basis points
    address public platformFeeRecipient;
    uint256 public nextContractId = 1;
    
    // Emergency pause mechanism
    bool public paused = false;
    
    // ============================================
    // STRUCTS
    // ============================================

    enum ContractStatus {
        Pending,        // Created, awaiting deposit
        Active,         // Funds deposited
        Completed,      // All milestones complete
        Cancelled,      // Cancelled before start
        Disputed        // In dispute
    }

    enum MilestoneStatus {
        Pending,
        Approved,
        Disputed
    }

    struct Milestone {
        uint256 amount;
        string description;
        uint256 deadline;
        MilestoneStatus status;
        uint256 approvedAt;
    }

    struct Contract {
        uint256 id;
        address client;
        address freelancer;
        address paymentToken;
        uint256 totalAmount;
        uint256 releasedAmount;
        ContractStatus status;
        uint256 createdAt;
        uint256 completedAt;
        string ipfsHash; // Contract details on IPFS
        Milestone[] milestones;
    }

    // ============================================
    // MAPPINGS
    // ============================================

    mapping(uint256 => Contract) public contracts;
    mapping(address => uint256[]) public clientContracts;
    mapping(address => uint256[]) public freelancerContracts;
    
    // Supported payment tokens
    mapping(address => bool) public supportedTokens;

    // ============================================
    // EVENTS
    // ============================================

    event ContractCreated(
        uint256 indexed contractId,
        address indexed client,
        address indexed freelancer,
        address paymentToken,
        uint256 totalAmount
    );

    event FundsDeposited(
        uint256 indexed contractId,
        uint256 amount
    );

    event MilestoneApproved(
        uint256 indexed contractId,
        uint256 milestoneIndex,
        uint256 amount
    );

    event FundsReleased(
        uint256 indexed contractId,
        address indexed freelancer,
        uint256 amount
    );

    event DisputeOpened(
        uint256 indexed contractId,
        address indexed opener
    );

    event ContractCancelled(
        uint256 indexed contractId
    );

    event PlatformFeeUpdated(
        uint256 newFeePercent
    );

    event TokenSupportUpdated(
        address indexed token,
        bool supported
    );

    // ============================================
    // MODIFIERS
    // ============================================

    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    modifier onlyClient(uint256 contractId) {
        require(msg.sender == contracts[contractId].client, "Only client");
        _;
    }

    modifier onlyFreelancer(uint256 contractId) {
        require(msg.sender == contracts[contractId].freelancer, "Only freelancer");
        _;
    }

    modifier contractExists(uint256 contractId) {
        require(contracts[contractId].id == contractId, "Contract does not exist");
        _;
    }

    // ============================================
    // CONSTRUCTOR
    // ============================================

    constructor(address _platformFeeRecipient) {
        require(_platformFeeRecipient != address(0), "Invalid fee recipient");
        platformFeeRecipient = _platformFeeRecipient;
    }

    // ============================================
    // CORE FUNCTIONS
    // ============================================

    /**
     * @dev Create a new escrow contract
     * @param _freelancer Address of the freelancer
     * @param _paymentToken ERC20 token address for payment
     * @param _totalAmount Total contract amount
     * @param _milestoneAmounts Array of milestone amounts
     * @param _milestoneDescriptions Array of milestone descriptions
     * @param _milestoneDeadlines Array of milestone deadlines
     * @param _ipfsHash IPFS hash of full contract details
     */
    function createContract(
        address _freelancer,
        address _paymentToken,
        uint256 _totalAmount,
        uint256[] memory _milestoneAmounts,
        string[] memory _milestoneDescriptions,
        uint256[] memory _milestoneDeadlines,
        string memory _ipfsHash
    ) external whenNotPaused returns (uint256) {
        require(_freelancer != address(0), "Invalid freelancer");
        require(_freelancer != msg.sender, "Cannot hire yourself");
        require(supportedTokens[_paymentToken], "Token not supported");
        require(_totalAmount > 0, "Amount must be > 0");
        require(
            _milestoneAmounts.length == _milestoneDescriptions.length &&
            _milestoneAmounts.length == _milestoneDeadlines.length,
            "Milestone arrays length mismatch"
        );
        
        // Verify milestone amounts sum to total
        uint256 sum = 0;
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            require(_milestoneAmounts[i] > 0, "Milestone amount must be > 0");
            sum += _milestoneAmounts[i];
        }
        require(sum == _totalAmount, "Milestones must sum to total");

        uint256 contractId = nextContractId++;
        Contract storage newContract = contracts[contractId];
        newContract.id = contractId;
        newContract.client = msg.sender;
        newContract.freelancer = _freelancer;
        newContract.paymentToken = _paymentToken;
        newContract.totalAmount = _totalAmount;
        newContract.status = ContractStatus.Pending;
        newContract.createdAt = block.timestamp;
        newContract.ipfsHash = _ipfsHash;

        // Create milestones
        for (uint256 i = 0; i < _milestoneAmounts.length; i++) {
            newContract.milestones.push(Milestone({
                amount: _milestoneAmounts[i],
                description: _milestoneDescriptions[i],
                deadline: _milestoneDeadlines[i],
                status: MilestoneStatus.Pending,
                approvedAt: 0
            }));
        }

        clientContracts[msg.sender].push(contractId);
        freelancerContracts[_freelancer].push(contractId);

        emit ContractCreated(
            contractId,
            msg.sender,
            _freelancer,
            _paymentToken,
            _totalAmount
        );

        return contractId;
    }

    /**
     * @dev Client deposits funds into escrow
     * @param contractId The contract ID
     */
    function depositFunds(uint256 contractId)
        external
        nonReentrant
        whenNotPaused
        contractExists(contractId)
        onlyClient(contractId)
    {
        Contract storage c = contracts[contractId];
        require(c.status == ContractStatus.Pending, "Contract not pending");

        IERC20(c.paymentToken).safeTransferFrom(
            msg.sender,
            address(this),
            c.totalAmount
        );

        c.status = ContractStatus.Active;

        emit FundsDeposited(contractId, c.totalAmount);
    }

    /**
     * @dev Client approves a milestone
     * @param contractId The contract ID
     * @param milestoneIndex Index of the milestone to approve
     */
    function approveMilestone(uint256 contractId, uint256 milestoneIndex)
        external
        nonReentrant
        whenNotPaused
        contractExists(contractId)
        onlyClient(contractId)
    {
        Contract storage c = contracts[contractId];
        require(c.status == ContractStatus.Active, "Contract not active");
        require(milestoneIndex < c.milestones.length, "Invalid milestone");
        
        Milestone storage milestone = c.milestones[milestoneIndex];
        require(milestone.status == MilestoneStatus.Pending, "Milestone not pending");

        milestone.status = MilestoneStatus.Approved;
        milestone.approvedAt = block.timestamp;

        // Calculate platform fee
        uint256 platformFee = (milestone.amount * platformFeePercent) / 10000;
        uint256 freelancerAmount = milestone.amount - platformFee;

        // Release payment
        IERC20(c.paymentToken).safeTransfer(c.freelancer, freelancerAmount);
        IERC20(c.paymentToken).safeTransfer(platformFeeRecipient, platformFee);

        c.releasedAmount += milestone.amount;

        emit MilestoneApproved(contractId, milestoneIndex, milestone.amount);
        emit FundsReleased(contractId, c.freelancer, freelancerAmount);

        // Check if all milestones are complete
        bool allComplete = true;
        for (uint256 i = 0; i < c.milestones.length; i++) {
            if (c.milestones[i].status != MilestoneStatus.Approved) {
                allComplete = false;
                break;
            }
        }

        if (allComplete) {
            c.status = ContractStatus.Completed;
            c.completedAt = block.timestamp;
        }
    }

    /**
     * @dev Open a dispute (placeholder for future appeal system)
     * @param contractId The contract ID
     */
    function openDispute(uint256 contractId)
        external
        whenNotPaused
        contractExists(contractId)
    {
        Contract storage c = contracts[contractId];
        require(
            msg.sender == c.client || msg.sender == c.freelancer,
            "Only parties can dispute"
        );
        require(c.status == ContractStatus.Active, "Contract not active");

        c.status = ContractStatus.Disputed;

        emit DisputeOpened(contractId, msg.sender);
    }

    /**
     * @dev Cancel contract before deposit (both parties must agree)
     * @param contractId The contract ID
     */
    function cancelContract(uint256 contractId)
        external
        whenNotPaused
        contractExists(contractId)
    {
        Contract storage c = contracts[contractId];
        require(
            msg.sender == c.client || msg.sender == c.freelancer,
            "Only parties can cancel"
        );
        require(c.status == ContractStatus.Pending, "Can only cancel pending");

        c.status = ContractStatus.Cancelled;

        emit ContractCancelled(contractId);
    }

    // ============================================
    // VIEW FUNCTIONS
    // ============================================

    function getContract(uint256 contractId)
        external
        view
        returns (
            address client,
            address freelancer,
            address paymentToken,
            uint256 totalAmount,
            uint256 releasedAmount,
            ContractStatus status,
            uint256 createdAt,
            string memory ipfsHash
        )
    {
        Contract storage c = contracts[contractId];
        return (
            c.client,
            c.freelancer,
            c.paymentToken,
            c.totalAmount,
            c.releasedAmount,
            c.status,
            c.createdAt,
            c.ipfsHash
        );
    }

    function getMilestone(uint256 contractId, uint256 milestoneIndex)
        external
        view
        returns (
            uint256 amount,
            string memory description,
            uint256 deadline,
            MilestoneStatus status,
            uint256 approvedAt
        )
    {
        Milestone storage m = contracts[contractId].milestones[milestoneIndex];
        return (m.amount, m.description, m.deadline, m.status, m.approvedAt);
    }

    function getMilestoneCount(uint256 contractId)
        external
        view
        returns (uint256)
    {
        return contracts[contractId].milestones.length;
    }

    function getClientContracts(address client)
        external
        view
        returns (uint256[] memory)
    {
        return clientContracts[client];
    }

    function getFreelancerContracts(address freelancer)
        external
        view
        returns (uint256[] memory)
    {
        return freelancerContracts[freelancer];
    }

    // ============================================
    // ADMIN FUNCTIONS
    // ============================================

    function setPlatformFee(uint256 _newFeePercent) external onlyOwner {
        require(_newFeePercent <= 1000, "Fee too high (max 10%)");
        platformFeePercent = _newFeePercent;
        emit PlatformFeeUpdated(_newFeePercent);
    }

    function setPlatformFeeRecipient(address _newRecipient) external onlyOwner {
        require(_newRecipient != address(0), "Invalid recipient");
        platformFeeRecipient = _newRecipient;
    }

    function setSupportedToken(address token, bool supported) external onlyOwner {
        supportedTokens[token] = supported;
        emit TokenSupportUpdated(token, supported);
    }

    function pause() external onlyOwner {
        paused = true;
    }

    function unpause() external onlyOwner {
        paused = false;
    }

    /**
     * @dev Emergency function to resolve dispute (temporary, until appeal system)
     * @param contractId The contract ID
     * @param refundPercent Percentage to refund client (0-10000)
     */
    function resolveDispute(
        uint256 contractId,
        uint256 refundPercent
    ) external onlyOwner contractExists(contractId) {
        Contract storage c = contracts[contractId];
        require(c.status == ContractStatus.Disputed, "Not disputed");
        require(refundPercent <= 10000, "Invalid percent");

        uint256 remainingAmount = c.totalAmount - c.releasedAmount;
        uint256 refundAmount = (remainingAmount * refundPercent) / 10000;
        uint256 freelancerAmount = remainingAmount - refundAmount;

        if (refundAmount > 0) {
            IERC20(c.paymentToken).safeTransfer(c.client, refundAmount);
        }
        if (freelancerAmount > 0) {
            IERC20(c.paymentToken).safeTransfer(c.freelancer, freelancerAmount);
        }

        c.releasedAmount = c.totalAmount;
        c.status = ContractStatus.Completed;
        c.completedAt = block.timestamp;
    }
}
