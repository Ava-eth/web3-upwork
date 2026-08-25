// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title QuestNFTBadge
 * @notice Represents an ERC-721 style NFT Badge collection deployed for a specific WorkChain quest.
 */
contract QuestNFTBadge {
    string public name;
    string public symbol;
    address public factory;
    address public owner;
    uint256 public nextTokenId;
    bytes32 public questId;
    string public baseURI;

    mapping(uint256 => address) private _owners;
    mapping(address => uint256) private _balances;
    mapping(uint256 => string) private _tokenURIs;
    mapping(address => bool) public hasClaimed;

    event Transfer(address indexed from, address indexed to, uint256 indexed tokenId);
    event BadgeMinted(address indexed recipient, uint256 indexed tokenId, string tokenURI);

    modifier onlyOwnerOrFactory() {
        require(msg.sender == owner || msg.sender == factory, "Only owner or factory");
        _;
    }

    constructor(
        string memory _name,
        string memory _symbol,
        bytes32 _questId,
        string memory _baseURI,
        address _owner,
        address _factory
    ) {
        name = _name;
        symbol = _symbol;
        questId = _questId;
        baseURI = _baseURI;
        owner = _owner;
        factory = _factory;
        nextTokenId = 1;
    }

    function mintBadge(address recipient, string memory metadataURI) external onlyOwnerOrFactory returns (uint256) {
        require(!hasClaimed[recipient], "Already claimed NFT badge");
        uint256 tokenId = nextTokenId++;
        _owners[tokenId] = recipient;
        _balances[recipient] += 1;
        hasClaimed[recipient] = true;
        _tokenURIs[tokenId] = metadataURI;

        emit Transfer(address(0), recipient, tokenId);
        emit BadgeMinted(recipient, tokenId, metadataURI);
        return tokenId;
    }

    function ownerOf(uint256 tokenId) external view returns (address) {
        address tokenOwner = _owners[tokenId];
        require(tokenOwner != address(0), "Nonexistent token");
        return tokenOwner;
    }

    function balanceOf(address ownerAddr) external view returns (uint256) {
        require(ownerAddr != address(0), "Zero address query");
        return _balances[ownerAddr];
    }

    function tokenURI(uint256 tokenId) external view returns (string memory) {
        require(_owners[tokenId] != address(0), "Nonexistent token");
        if (bytes(_tokenURIs[tokenId]).length > 0) {
            return _tokenURIs[tokenId];
        }
        return baseURI;
    }
}
