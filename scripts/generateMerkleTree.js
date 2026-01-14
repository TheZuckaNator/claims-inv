const { StandardMerkleTree } = require("@openzeppelin/merkle-tree");
const fs = require("fs");
const path = require("path");

/**
 * Generate a Merkle tree from a list of allocations
 * 
 * Usage:
 *   node scripts/generateMerkleTree.js [input_file] [output_file]
 * 
 * Input file format (JSON):
 * [
 *   { "address": "0x...", "amount": "1000000000000000000000" },
 *   { "address": "0x...", "amount": "500000000000000000000" }
 * ]
 */

// Example allocations (replace with your actual data or load from file)
const EXAMPLE_ALLOCATIONS = [
  { address: "0x1111111111111111111111111111111111111111", amount: "1000000000000000000000" }, // 1000 tokens
  { address: "0x2222222222222222222222222222222222222222", amount: "500000000000000000000" },  // 500 tokens
  { address: "0x3333333333333333333333333333333333333333", amount: "250000000000000000000" },  // 250 tokens
  { address: "0x4444444444444444444444444444444444444444", amount: "100000000000000000000" },  // 100 tokens
  { address: "0x5555555555555555555555555555555555555555", amount: "50000000000000000000" },   // 50 tokens
];

function generateMerkleTree(allocations) {
  // Format values for the tree: [address, amount]
  const values = allocations.map(({ address, amount }) => [
    address.toLowerCase(),
    amount.toString(),
  ]);

  // Create the tree with the leaf encoding matching the contract
  // Contract uses: keccak256(abi.encode(claimer, amount))
  const tree = StandardMerkleTree.of(values, ["address", "uint256"]);

  return tree;
}

function generateProofsMap(tree) {
  const proofs = {};
  
  for (const [i, v] of tree.entries()) {
    const address = v[0].toLowerCase();
    const amount = v[1];
    const proof = tree.getProof(i);
    
    proofs[address] = {
      amount,
      proof,
    };
  }

  return proofs;
}

function main() {
  const args = process.argv.slice(2);
  const inputFile = args[0];
  const outputFile = args[1] || "merkle-output.json";

  let allocations;

  if (inputFile) {
    // Load from file
    const inputPath = path.resolve(inputFile);
    console.log(`Loading allocations from: ${inputPath}`);
    const data = fs.readFileSync(inputPath, "utf8");
    allocations = JSON.parse(data);
  } else {
    // Use example allocations
    console.log("No input file provided. Using example allocations.");
    allocations = EXAMPLE_ALLOCATIONS;
  }

  console.log(`\nProcessing ${allocations.length} allocations...`);

  // Validate allocations
  let totalAllocation = BigInt(0);
  for (const { address, amount } of allocations) {
    if (!address || !address.match(/^0x[a-fA-F0-9]{40}$/)) {
      throw new Error(`Invalid address: ${address}`);
    }
    if (!amount || BigInt(amount) <= 0) {
      throw new Error(`Invalid amount for ${address}: ${amount}`);
    }
    totalAllocation += BigInt(amount);
  }

  // Generate tree
  const tree = generateMerkleTree(allocations);
  const root = tree.root;
  const proofs = generateProofsMap(tree);

  // Calculate stats
  const totalTokens = Number(totalAllocation / BigInt(10 ** 18));

  console.log("\n" + "=".repeat(60));
  console.log("MERKLE TREE GENERATED");
  console.log("=".repeat(60));
  console.log(`Merkle Root: ${root}`);
  console.log(`Total Addresses: ${allocations.length}`);
  console.log(`Total Allocation: ${totalTokens.toLocaleString()} tokens`);
  console.log("=".repeat(60));

  // Prepare output
  const output = {
    root,
    totalAddresses: allocations.length,
    totalAllocation: totalAllocation.toString(),
    generatedAt: new Date().toISOString(),
    proofs,
  };

  // Save to file
  const outputPath = path.resolve(outputFile);
  fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));
  console.log(`\nOutput saved to: ${outputPath}`);

  // Also save tree for potential later use
  const treePath = path.resolve(outputFile.replace(".json", "-tree.json"));
  fs.writeFileSync(treePath, JSON.stringify(tree.dump(), null, 2));
  console.log(`Tree data saved to: ${treePath}`);

  // Print example usage
  console.log("\n" + "=".repeat(60));
  console.log("NEXT STEPS");
  console.log("=".repeat(60));
  console.log("1. Add this to your .env file:");
  console.log(`   MERKLE_ROOT=${root}`);
  console.log("");
  console.log("2. Example proof lookup:");
  const firstAddress = Object.keys(proofs)[0];
  console.log(`   Address: ${firstAddress}`);
  console.log(`   Amount: ${proofs[firstAddress].amount}`);
  console.log(`   Proof: ${JSON.stringify(proofs[firstAddress].proof)}`);
  console.log("=".repeat(60));

  return { root, proofs, totalAllocation: totalAllocation.toString() };
}

// Export for use as module
module.exports = { generateMerkleTree, generateProofsMap };

// Run if called directly
if (require.main === module) {
  main();
}
