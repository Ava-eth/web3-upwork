// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract WorkNameService {
    error Unauthorized();
    error InvalidLabel();
    error NameUnavailable();
    error InvalidDuration();
    error InsufficientPayment();
    error NotNameOwner();
    error WithdrawFailed();

    struct NameRecord {
        address owner;
        address resolver;
        uint64 expiresAt;
    }

    address public owner;
    address public treasury;
    uint256 public pricePerYear;
    uint64 public constant MIN_REGISTRATION_DURATION = 30 days;
    uint64 public constant MAX_REGISTRATION_DURATION = 10 * 365 days;
    mapping(bytes32 labelhash => NameRecord) private records;

    event NameRegistered(bytes32 indexed labelhash, string label, address indexed registrant, uint64 expiresAt);
    event NameRenewed(bytes32 indexed labelhash, uint64 expiresAt);
    event ResolverChanged(bytes32 indexed labelhash, address indexed resolver);
    event TreasuryChanged(address indexed treasury);
    event PriceChanged(uint256 pricePerYear);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    constructor(address initialOwner, address initialTreasury, uint256 initialPricePerYear) {
        if (initialOwner == address(0) || initialTreasury == address(0)) revert Unauthorized();
        owner = initialOwner;
        treasury = initialTreasury;
        pricePerYear = initialPricePerYear;
        emit OwnershipTransferred(address(0), initialOwner);
        emit TreasuryChanged(initialTreasury);
        emit PriceChanged(initialPricePerYear);
    }

    function register(string calldata label, address registrant, uint64 duration) external payable {
        bytes32 nameHash = _labelhash(label);
        NameRecord storage record = records[nameHash];
        if (record.expiresAt > block.timestamp) revert NameUnavailable();
        _collectFee(duration);
        uint64 expiresAt = uint64(block.timestamp) + duration;
        record.owner = registrant == address(0) ? msg.sender : registrant;
        record.resolver = address(0);
        record.expiresAt = expiresAt;
        emit NameRegistered(nameHash, label, record.owner, expiresAt);
    }

    function renew(bytes32 nameHash, uint64 duration) external payable {
        NameRecord storage record = records[nameHash];
        if (record.owner == address(0)) revert NameUnavailable();
        _collectFee(duration);
        uint64 start = record.expiresAt > block.timestamp ? record.expiresAt : uint64(block.timestamp);
        record.expiresAt = start + duration;
        emit NameRenewed(nameHash, record.expiresAt);
    }

    function setResolver(bytes32 nameHash, address resolver) external {
        NameRecord storage record = records[nameHash];
        if (record.owner != msg.sender || record.expiresAt <= block.timestamp) revert NotNameOwner();
        record.resolver = resolver;
        emit ResolverChanged(nameHash, resolver);
    }

    function recordOf(bytes32 nameHash) external view returns (NameRecord memory) {
        return records[nameHash];
    }

    function labelhash(string calldata label) external pure returns (bytes32) {
        return _labelhash(label);
    }

    function setTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert Unauthorized();
        treasury = newTreasury;
        emit TreasuryChanged(newTreasury);
    }

    function setPricePerYear(uint256 newPricePerYear) external onlyOwner {
        pricePerYear = newPricePerYear;
        emit PriceChanged(newPricePerYear);
    }

    function transferOwnership(address newOwner) external onlyOwner {
        if (newOwner == address(0)) revert Unauthorized();
        emit OwnershipTransferred(owner, newOwner);
        owner = newOwner;
    }

    function withdraw() external onlyOwner {
        (bool sent,) = treasury.call{value: address(this).balance}("");
        if (!sent) revert WithdrawFailed();
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    function _collectFee(uint64 duration) private {
        if (duration < MIN_REGISTRATION_DURATION || duration > MAX_REGISTRATION_DURATION) revert InvalidDuration();
        uint256 fee = (pricePerYear * duration) / 365 days;
        if (msg.value < fee) revert InsufficientPayment();
    }

    function _labelhash(string calldata label) private pure returns (bytes32) {
        bytes memory labelBytes = bytes(label);
        if (labelBytes.length == 0 || labelBytes.length > 63) revert InvalidLabel();
        return keccak256(labelBytes);
    }
}
