const hre = require("hardhat");
require("dotenv").config();

/**
 * Verify a deployed contract on block explorer
 * 
 * Usage:
 *   npx hardhat run scripts/verify.js --network <network>
 * 
 * Required env vars:
 *   - CONTRACT_ADDRESS: The deployed contract address
 *   - TOKEN_ADDRESS, FUNDING_WALLET, MERKLE_ROOT, CLAIM_START_TIME, CLAIM_END_TIME
 */

async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS;
  
  if (!contractAddress) {
    throw new Error("CONTRACT_ADDRESS not set in .env");
  }

  const tokenAddress = process.env.TOKEN_ADDRESS;
  const fundingWallet = process.env.FUNDING_WALLET;
  const merkleRoot = process.env.MERKLE_ROOT;
  const claimStartTime = process.env.CLAIM_START_TIME;
  const claimEndTime = process.env.CLAIM_END_TIME;

  console.log("Verifying contract:", contractAddress);
  console.log("Network:", hre.network.name);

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
    console.log("✅ Contract verified successfully!");
  } catch (error) {
    if (error.message.includes("Already Verified")) {
      console.log("Contract is already verified!");
    } else {
      console.error("Verification failed:", error.message);
      process.exit(1);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
