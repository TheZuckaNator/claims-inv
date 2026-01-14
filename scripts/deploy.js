const hre = require("hardhat");
require("dotenv").config();

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;

  console.log("=".repeat(60));
  console.log("ERC20MerkleClaim Deployment Script");
  console.log("=".repeat(60));
  console.log(`Network: ${network}`);
  console.log(`Deployer: ${deployer.address}`);
  
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`Balance: ${hre.ethers.formatEther(balance)} ETH`);
  console.log("=".repeat(60));

  // Get deployment parameters from environment
  const tokenAddress = process.env.TOKEN_ADDRESS;
  const fundingWallet = process.env.FUNDING_WALLET;
  const merkleRoot = process.env.MERKLE_ROOT;
  const claimStartTime = process.env.CLAIM_START_TIME;
  const claimEndTime = process.env.CLAIM_END_TIME;

  // Validate parameters
  if (!tokenAddress || tokenAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error("TOKEN_ADDRESS not set in .env");
  }
  if (!fundingWallet || fundingWallet === "0x0000000000000000000000000000000000000000") {
    throw new Error("FUNDING_WALLET not set in .env");
  }
  if (!merkleRoot || merkleRoot === "0x0000000000000000000000000000000000000000000000000000000000000000") {
    throw new Error("MERKLE_ROOT not set in .env");
  }
  if (!claimStartTime || !claimEndTime) {
    throw new Error("CLAIM_START_TIME and CLAIM_END_TIME must be set in .env");
  }

  console.log("Deployment Parameters:");
  console.log(`  Token: ${tokenAddress}`);
  console.log(`  Funding Wallet: ${fundingWallet}`);
  console.log(`  Merkle Root: ${merkleRoot}`);
  console.log(`  Claim Start: ${new Date(claimStartTime * 1000).toISOString()}`);
  console.log(`  Claim End: ${new Date(claimEndTime * 1000).toISOString()}`);
  console.log("=".repeat(60));

  // Deploy contract
  console.log("Deploying ERC20MerkleClaim...");
  
  const ERC20MerkleClaim = await hre.ethers.getContractFactory("ERC20MerkleClaim");
  const merkleClaim = await ERC20MerkleClaim.deploy(
    tokenAddress,
    fundingWallet,
    merkleRoot,
    claimStartTime,
    claimEndTime
  );

  await merkleClaim.waitForDeployment();
  const contractAddress = await merkleClaim.getAddress();

  console.log(`✅ ERC20MerkleClaim deployed to: ${contractAddress}`);
  console.log("=".repeat(60));

  // Verify contract on block explorer (if not localhost)
  if (network !== "hardhat" && network !== "localhost") {
    console.log("Waiting for block confirmations...");
    await merkleClaim.deploymentTransaction().wait(5);

    console.log("Verifying contract on block explorer...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [
          tokenAddress,
          fundingWallet,
          merkleRoot,
          claimStartTime,
          claimEndTime,
        ],
      });
      console.log("✅ Contract verified!");
    } catch (error) {
      if (error.message.includes("Already Verified")) {
        console.log("Contract already verified!");
      } else {
        console.log("Verification failed:", error.message);
      }
    }
  }

  console.log("=".repeat(60));
  console.log("DEPLOYMENT COMPLETE");
  console.log("=".repeat(60));
  console.log(`Contract Address: ${contractAddress}`);
  console.log("");
  console.log("Next Steps:");
  console.log(`1. Approve the contract to spend tokens from funding wallet:`);
  console.log(`   token.approve("${contractAddress}", totalAllocationAmount)`);
  console.log("");
  console.log(`2. Update frontend config with contract address`);
  console.log("");
  console.log(`3. Verify the merkle root matches your allocations`);
  console.log("=".repeat(60));

  // Return deployment info for scripting
  return {
    contractAddress,
    tokenAddress,
    fundingWallet,
    merkleRoot,
    claimStartTime,
    claimEndTime,
    network,
  };
}

main()
  .then((result) => {
    console.log("\nDeployment info:", JSON.stringify(result, null, 2));
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
