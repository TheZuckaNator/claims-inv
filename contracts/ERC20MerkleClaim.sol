// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";

import {IERC20MerkleClaim} from "./interfaces/IERC20MerkleClaim.sol";

/**
 * @title ERC20MerkleClaim
 * @notice One-time Merkle-based full allocation claim for ERC-20 tokens.
 * @dev Leaf format: keccak256(abi.encode(claimer, amount))
 *      Tokens are transferred from a designated funding wallet that must approve this contract.
 */
contract ERC20MerkleClaim is IERC20MerkleClaim, ReentrancyGuard, Ownable, Pausable {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    address public fundingWallet;
    bytes32 public merkleRoot;
    uint256 public claimStartTime;
    uint256 public claimEndTime;

    mapping(address => bool) public hasClaimed;
    mapping(address => uint256) public claimedAmount;

    uint256 public totalClaimed;

    constructor(
        address _token,
        address _fundingWallet,
        bytes32 _merkleRoot,
        uint256 _startTime,
        uint256 _endTime
    ) Ownable(msg.sender) {
        if (_token == address(0)) revert ZeroAddress();
        if (_fundingWallet == address(0)) revert ZeroAddress();
        if (_startTime >= _endTime) revert InvalidTimeWindow();

        token = IERC20(_token);
        fundingWallet = _fundingWallet;
        merkleRoot = _merkleRoot;
        claimStartTime = _startTime;
        claimEndTime = _endTime;
    }

    /**
     * @notice Claim tokens using a Merkle proof
     * @param amount The amount of tokens to claim
     * @param merkleProof The Merkle proof verifying the claim
     */
    function claim(uint256 amount, bytes32[] calldata merkleProof)
        external
        nonReentrant
        whenNotPaused
    {
        if (block.timestamp < claimStartTime) revert ClaimWindowNotOpen();
        if (block.timestamp > claimEndTime) revert ClaimWindowEnded();
        if (hasClaimed[msg.sender]) revert AlreadyClaimed();

        bytes32 leaf = keccak256(abi.encode(msg.sender, amount));
        if (!MerkleProof.verify(merkleProof, merkleRoot, leaf)) revert InvalidProof();

        hasClaimed[msg.sender] = true;
        claimedAmount[msg.sender] = amount;
        totalClaimed += amount;

        token.safeTransferFrom(fundingWallet, msg.sender, amount);

        emit Claimed(msg.sender, amount);
    }

    /**
     * @notice Check if an address can claim with the given proof
     * @param claimer The address attempting to claim
     * @param amount The amount being claimed
     * @param merkleProof The Merkle proof
     * @return bool Whether the claim is valid
     */
    function canClaim(address claimer, uint256 amount, bytes32[] calldata merkleProof)
        external
        view
        returns (bool)
    {
        if (block.timestamp < claimStartTime || block.timestamp > claimEndTime) return false;
        if (hasClaimed[claimer]) return false;

        bytes32 leaf = keccak256(abi.encode(claimer, amount));
        return MerkleProof.verify(merkleProof, merkleRoot, leaf);
    }

    /**
     * @notice Update the Merkle root (owner only)
     * @param newMerkleRoot The new Merkle root
     */
    function setMerkleRoot(bytes32 newMerkleRoot) external onlyOwner {
        emit MerkleRootUpdated(merkleRoot, newMerkleRoot);
        merkleRoot = newMerkleRoot;
    }

    /**
     * @notice Update the funding wallet (owner only)
     * @param newFundingWallet The new funding wallet address
     */
    function setFundingWallet(address newFundingWallet) external onlyOwner {
        if (newFundingWallet == address(0)) revert ZeroAddress();
        emit FundingWalletUpdated(fundingWallet, newFundingWallet);
        fundingWallet = newFundingWallet;
    }

    /**
     * @notice Update the claim window (owner only)
     * @param startTime New start time
     * @param endTime New end time
     */
    function setClaimWindow(uint256 startTime, uint256 endTime) external onlyOwner {
        if (startTime >= endTime) revert InvalidTimeWindow();
        claimStartTime = startTime;
        claimEndTime = endTime;
        emit ClaimWindowUpdated(startTime, endTime);
    }

    /**
     * @notice Pause claiming (owner only)
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @notice Unpause claiming (owner only)
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @notice Emergency withdraw tokens sent directly to contract (owner only)
     * @param amount Amount to withdraw
     * @param recipient Recipient address
     */
    function emergencyWithdraw(uint256 amount, address recipient) external onlyOwner {
        if (recipient == address(0)) revert ZeroAddress();
        token.safeTransfer(recipient, amount);
    }
}
