// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./QuestNFTBadge.sol";

/**
 * @title QuestBadgeFactory
 * @notice Factory contract that deploys individual QuestNFTBadge collections for WorkChain quests,
 * registers IPFS metadata URIs, and processes NFT badge claims.
 */
contract QuestBadgeFactory {
    address public owner;

    // Quest ID => Deployed NFT Badge Contract Address
    mapping(bytes32 => address) public questBadges;
    mapping(address => bytes32) public badgeToQuest;
    address[] public allBadges;

    event BadgeCollectionCreated(bytes32 indexed questId, address indexed badgeAddress, string name, string symbol, string baseURI);
    event BadgeClaimed(bytes32 indexed questId, address indexed participant, address indexed badgeAddress, uint256 tokenId);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function createBadgeCollection(
        bytes32 questId,
        string memory name,
        string memory symbol,
        string memory baseURI
    ) external returns (address) {
        require(questBadges[questId] == address(0), "Collection already exists for quest");

        QuestNFTBadge newBadge = new QuestNFTBadge(name, symbol, questId, baseURI, owner, address(this));
        address badgeAddress = address(newBadge);
        
        questBadges[questId] = badgeAddress;
        badgeToQuest[badgeAddress] = questId;
        allBadges.push(badgeAddress);

        emit BadgeCollectionCreated(questId, badgeAddress, name, symbol, baseURI);
        return badgeAddress;
    }

    function mintQuestBadge(bytes32 questId, address recipient, string memory metadataURI) external returns (uint256) {
        address badgeAddress = questBadges[questId];
        require(badgeAddress != address(0), "Badge collection not deployed for quest");

        uint256 tokenId = QuestNFTBadge(badgeAddress).mintBadge(recipient, metadataURI);
        emit BadgeClaimed(questId, recipient, badgeAddress, tokenId);
        return tokenId;
    }

    function getBadgeCollection(bytes32 questId) external view returns (address) {
        return questBadges[questId];
    }

    function getAllCollections() external view returns (address[] memory) {
        return allBadges;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid owner");
        owner = newOwner;
    }
}
