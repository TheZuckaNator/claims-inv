// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20MerkleClaim {
    // Errors
    error ZeroAddress();
    error InvalidTimeWindow();
    error ClaimWindowNotOpen();
    error ClaimWindowEnded();
    error AlreadyClaimed();
    error InvalidProof();

    // Events
    event Claimed(address indexed claimer, uint256 amount);
    event ClaimWindowUpdated(uint256 startTime, uint256 endTime);
    event MerkleRootUpdated(bytes32 oldRoot, bytes32 newRoot);
    event FundingWalletUpdated(address indexed oldWallet, address indexed newWallet);
}
