const hre = require("hardhat");
const { StandardMerkleTree } = require("@openzeppelin/merkle-tree");

/**
 * Deploy contracts to local hardhat network for testing
 * 
 * Usage:
 *   npx hardhat node
 *   npx hardhat run scripts/deployLocal.js --network localhost
 */

async function main() {
  const [deployer, fundingWallet, user1, user2, user3] = await hre.ethers.getSigners();

  console.log("=".repeat(60));
  console.log("LOCAL DEPLOYMENT FOR TESTING");
  console.log("=".repeat(60));
  console.log(`Deployer: ${deployer.address}`);
  console.log(`Funding Wallet: ${fundingWallet.address}`);
  console.log(`Test Users: ${user1.address}, ${user2.address}, ${user3.address}`);
  console.log("=".repeat(60));

  // 1. Deploy Mock Token
  console.log("\n1. Deploying MockERC20...");
  const MockERC20 = await hre.ethers.getContractFactory("MockERC20");
  const token = await MockERC20.deploy("Test Token", "TEST", 18);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`   Token deployed: ${tokenAddress}`);

  // 2. Mint tokens to funding wallet
  console.log("\n2. Minting tokens to funding wallet...");
  const mintAmount = hre.ethers.parseEther("100000"); // 100k tokens
  await token.mint(fundingWallet.address, mintAmount);
  console.log(`   Minted ${hre.ethers.formatEther(mintAmount)} TEST to ${fundingWallet.address}`);

  // 3. Create allocations and merkle tree
  console.log("\n3. Creating Merkle tree...");
  const allocations = [
    { address: user1.address.toLowerCase(), amount: hre.ethers.parseEther("1000").toString() },
    { address: user2.address.toLowerCase(), amount: hre.ethers.parseEther("500").toString() },
    { address: user3.address.toLowerCase(), amount: hre.ethers.parseEther("250").toString() },
  ];

  const values = allocations.map(({ address, amount }) => [address, amount]);
  const tree = StandardMerkleTree.of(values, ["address", "uint256"]);
  const merkleRoot = tree.root;
  console.log(`   Merkle Root: ${merkleRoot}`);

  // Generate proofs
  const proofs = {};
  for (const [i, v] of tree.entries()) {
    proofs[v[0]] = {
      amount: v[1],
      proof: tree.getProof(i),
    };
  }

  // 4. Deploy MerkleClaim contract
  console.log("\n4. Deploying ERC20MerkleClaim...");
  const currentBlock = await hre.ethers.provider.getBlock("latest");
  const claimStartTime = currentBlock.timestamp + 60; // Start in 1 minute
  const claimEndTime = currentBlock.timestamp + 7 * 24 * 60 * 60; // End in 1 week

  const ERC20MerkleClaim = await hre.ethers.getContractFactory("ERC20MerkleClaim");
  const merkleClaim = await ERC20MerkleClaim.deploy(
    tokenAddress,
    fundingWallet.address,
    merkleRoot,
    claimStartTime,
    claimEndTime
  );
  await merkleClaim.waitForDeployment();
  const claimAddress = await merkleClaim.getAddress();
  console.log(`   MerkleClaim deployed: ${claimAddress}`);

  // 5. Approve tokens
  console.log("\n5. Approving tokens for claim contract...");
  const totalAllocation = allocations.reduce(
    (sum, a) => sum + BigInt(a.amount),
    0n
  );
  await token.connect(fundingWallet).approve(claimAddress, totalAllocation);
  console.log(`   Approved ${hre.ethers.formatEther(totalAllocation)} TEST`);

  // Print summary
  console.log("\n" + "=".repeat(60));
  console.log("DEPLOYMENT COMPLETE");
  console.log("=".repeat(60));
  console.log(`Token Address: ${tokenAddress}`);
  console.log(`MerkleClaim Address: ${claimAddress}`);
  console.log(`Merkle Root: ${merkleRoot}`);
  console.log(`Claim Start: ${new Date(claimStartTime * 1000).toISOString()}`);
  console.log(`Claim End: ${new Date(claimEndTime * 1000).toISOString()}`);
  console.log("=".repeat(60));

  console.log("\nTEST ALLOCATIONS:");
  for (const [address, data] of Object.entries(proofs)) {
    console.log(`\n  Address: ${address}`);
    console.log(`  Amount: ${hre.ethers.formatEther(data.amount)} TEST`);
    console.log(`  Proof: ${JSON.stringify(data.proof)}`);
  }

  console.log("\n" + "=".repeat(60));
  console.log("FRONTEND CONFIG");
  console.log("=".repeat(60));
  console.log(`
Add to src/config/contracts.js:

CONTRACT_ADDRESSES: {
  31337: {
    merkleClaim: '${claimAddress}',
    token: '${tokenAddress}',
  },
}
  `);

  console.log(`
Add to src/components/ClaimCard.jsx DEMO_ALLOCATIONS:

const DEMO_ALLOCATIONS = {
  '${user1.address.toLowerCase()}': {
    amount: ${allocations[0].amount}n,
    proof: ${JSON.stringify(proofs[user1.address.toLowerCase()].proof)},
  },
  '${user2.address.toLowerCase()}': {
    amount: ${allocations[1].amount}n,
    proof: ${JSON.stringify(proofs[user2.address.toLowerCase()].proof)},
  },
  '${user3.address.toLowerCase()}': {
    amount: ${allocations[2].amount}n,
    proof: ${JSON.stringify(proofs[user3.address.toLowerCase()].proof)},
  },
};
  `);

  return {
    token: tokenAddress,
    merkleClaim: claimAddress,
    merkleRoot,
    proofs,
    allocations,
  };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
