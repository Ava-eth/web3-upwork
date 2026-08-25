// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title WorkEscrow
 * @notice Individual, immutable escrow instance funded with Native CGT (native WORK gas token).
 */
contract WorkEscrow {
    enum Status { Funded, WorkSubmitted, ClientApproved, Released, Appealed, Refunded }

    address public factory;
    address public arbiter;
    address public client;
    address public freelancer;
    bytes32 public milestoneId;
    uint256 public amount;
    uint256 public responseWindow;

    Status public status;
    string public proofHash;
    string public cancelReason;
    uint256 public submittedAt;
    bool public clientApproved;
    bool public freelancerConfirmed;

    event WorkSubmitted(bytes32 indexed milestoneId, string proofHash, uint256 submittedAt);
    event ClientApproved(bytes32 indexed milestoneId);
    event FreelancerConfirmed(bytes32 indexed milestoneId);
    event EscrowReleased(bytes32 indexed milestoneId, address indexed freelancer, uint256 amount);
    event AppealTriggered(bytes32 indexed milestoneId, string reason);
    event DisputeResolved(bytes32 indexed milestoneId, address winner, uint256 clientAmount, uint256 freelancerAmount);

    modifier onlyClient() {
        require(msg.sender == client, "Only client");
        _;
    }

    modifier onlyFreelancer() {
        require(msg.sender == freelancer, "Only freelancer");
        _;
    }

    modifier onlyArbiter() {
        require(msg.sender == arbiter, "Only arbiter");
        _;
    }

    constructor(
        address _arbiter,
        address _client,
        address _freelancer,
        bytes32 _milestoneId,
        uint256 _responseWindow
    ) payable {
        require(msg.value > 0, "Escrow funding required");
        factory = msg.sender;
        arbiter = _arbiter;
        client = _client;
        freelancer = _freelancer;
        milestoneId = _milestoneId;
        amount = msg.value;
        responseWindow = _responseWindow > 0 ? _responseWindow : 3 days;
        status = Status.Funded;
    }

    receive() external payable {}

    /** Step 1: Freelancer submits deliverable proof */
    function submitWorkProof(string memory _proofHash) external onlyFreelancer {
        require(status == Status.Funded || status == Status.WorkSubmitted, "Cannot submit in current status");
        proofHash = _proofHash;
        submittedAt = block.timestamp;
        status = Status.WorkSubmitted;

        emit WorkSubmitted(milestoneId, _proofHash, submittedAt);
    }

    /** Step 2: Client approves deliverable */
    function approveByClient() external onlyClient {
        require(status == Status.WorkSubmitted, "Work must be submitted first");
        clientApproved = true;
        status = Status.ClientApproved;

        emit ClientApproved(milestoneId);
    }

    /** Step 3: Freelancer confirms completion & claims locked native CGT */
    function confirmByFreelancer() external onlyFreelancer {
        require(clientApproved, "Client approval required first");
        require(status == Status.ClientApproved, "Invalid status for completion");
        freelancerConfirmed = true;
        status = Status.Released;

        (bool success, ) = payable(freelancer).call{value: address(this).balance}("");
        require(success, "CGT payment release failed");

        emit FreelancerConfirmed(milestoneId);
        emit EscrowReleased(milestoneId, freelancer, amount);
    }

    /** Countdown Expiry: Auto-open Appeal if deadline passed without full completion */
    function triggerTimeoutAppeal() external {
        require(status == Status.WorkSubmitted || status == Status.ClientApproved, "Invalid status for timeout");
        require(block.timestamp > submittedAt + responseWindow, "Countdown not expired");

        status = Status.Appealed;
        cancelReason = "Approval deadline expired without confirmation";

        emit AppealTriggered(milestoneId, cancelReason);
    }

    /** Mid-Progress Cancellation: Requires mandatory explanation and opens Appeal */
    function cancelWithAppeal(string memory reason) external {
        require(msg.sender == client || msg.sender == freelancer, "Not authorized");
        require(status != Status.Released && status != Status.Refunded && status != Status.Appealed, "Escrow already finalized");
        require(bytes(reason).length > 0, "Cancellation reason required");

        status = Status.Appealed;
        cancelReason = reason;

        emit AppealTriggered(milestoneId, reason);
    }

    /** Admin Final Arbiter Resolution */
    function resolveDispute(uint256 clientRefundPct) external onlyArbiter {
        require(status == Status.Appealed, "Escrow not in appealed state");
        require(clientRefundPct <= 100, "Invalid refund percentage");

        uint256 total = address(this).balance;
        uint256 clientShare = (total * clientRefundPct) / 100;
        uint256 freelancerShare = total - clientShare;

        if (clientShare > 0) {
            (bool s1, ) = payable(client).call{value: clientShare}("");
            require(s1, "Client refund failed");
        }
        if (freelancerShare > 0) {
            (bool s2, ) = payable(freelancer).call{value: freelancerShare}("");
            require(s2, "Freelancer payment failed");
        }

        if (clientRefundPct >= 100) {
            status = Status.Refunded;
        } else {
            status = Status.Released;
        }

        address winner = clientRefundPct >= 50 ? client : freelancer;
        emit DisputeResolved(milestoneId, winner, clientShare, freelancerShare);
    }
}

/**
 * @title WorkEscrowFactory
 * @notice Factory contract to deploy and track immutable Native CGT milestone escrows.
 */
contract WorkEscrowFactory {
    address public arbiter;
    mapping(bytes32 => address) public escrows;
    bytes32[] public milestoneIds;

    event EscrowCreated(bytes32 indexed milestoneId, address escrowAddress, address indexed client, address indexed freelancer, uint256 amount);

    modifier onlyArbiter() {
        require(msg.sender == arbiter, "Only arbiter");
        _;
    }

    constructor() {
        arbiter = msg.sender;
    }

    function createEscrow(
        bytes32 milestoneId,
        address freelancer,
        uint256 responseWindowSeconds
    ) external payable returns (address) {
        require(escrows[milestoneId] == address(0), "Escrow already exists for milestone");
        require(msg.value > 0, "Must fund escrow with CGT");
        require(freelancer != address(0), "Invalid freelancer");

        WorkEscrow newEscrow = (new WorkEscrow){value: msg.value}(
            arbiter,
            msg.sender,
            freelancer,
            milestoneId,
            responseWindowSeconds
        );

        escrows[milestoneId] = address(newEscrow);
        milestoneIds.push(milestoneId);

        emit EscrowCreated(milestoneId, address(newEscrow), msg.sender, freelancer, msg.value);
        return address(newEscrow);
    }

    function setArbiter(address newArbiter) external onlyArbiter {
        require(newArbiter != address(0), "Invalid arbiter");
        arbiter = newArbiter;
    }

    function getEscrow(bytes32 milestoneId) external view returns (address) {
        return escrows[milestoneId];
    }
}
