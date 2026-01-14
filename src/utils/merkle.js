import { keccak256, encodePacked, encodeAbiParameters, parseAbiParameters } from 'viem';

/**
 * Generate a Merkle leaf from claimer address and amount
 * Must match contract: keccak256(abi.encode(claimer, amount))
 */
export function generateLeaf(claimer, amount) {
  const encoded = encodeAbiParameters(
    parseAbiParameters('address, uint256'),
    [claimer, amount]
  );
  return keccak256(encoded);
}

/**
 * Verify a Merkle proof locally
 */
export function verifyProof(proof, root, leaf) {
  let computedHash = leaf;

  for (const proofElement of proof) {
    if (computedHash <= proofElement) {
      computedHash = keccak256(encodePacked(['bytes32', 'bytes32'], [computedHash, proofElement]));
    } else {
      computedHash = keccak256(encodePacked(['bytes32', 'bytes32'], [proofElement, computedHash]));
    }
  }

  return computedHash === root;
}

/**
 * Build a Merkle tree from a list of claims
 * Returns the root and a map of address -> proof
 */
export function buildMerkleTree(claims) {
  // Generate leaves
  const leaves = claims.map(({ address, amount }) => ({
    address: address.toLowerCase(),
    amount,
    leaf: generateLeaf(address, amount),
  }));

  // Sort leaves for deterministic tree
  leaves.sort((a, b) => (a.leaf < b.leaf ? -1 : 1));

  // Build tree layers
  const layers = [leaves.map((l) => l.leaf)];

  while (layers[layers.length - 1].length > 1) {
    const currentLayer = layers[layers.length - 1];
    const nextLayer = [];

    for (let i = 0; i < currentLayer.length; i += 2) {
      if (i + 1 < currentLayer.length) {
        const left = currentLayer[i];
        const right = currentLayer[i + 1];
        const pair = left <= right ? [left, right] : [right, left];
        nextLayer.push(keccak256(encodePacked(['bytes32', 'bytes32'], pair)));
      } else {
        nextLayer.push(currentLayer[i]);
      }
    }

    layers.push(nextLayer);
  }

  const root = layers[layers.length - 1][0];

  // Generate proofs for each address
  const proofs = {};
  for (const { address, leaf } of leaves) {
    const proof = [];
    let currentHash = leaf;

    for (let layerIndex = 0; layerIndex < layers.length - 1; layerIndex++) {
      const layer = layers[layerIndex];
      const index = layer.findIndex((h) => h === currentHash);

      if (index === -1) break;

      const pairIndex = index % 2 === 0 ? index + 1 : index - 1;

      if (pairIndex < layer.length) {
        proof.push(layer[pairIndex]);
      }

      // Calculate parent hash
      const left = index % 2 === 0 ? currentHash : layer[pairIndex];
      const right = index % 2 === 0 ? layer[pairIndex] : currentHash;
      const pair = left <= right ? [left, right] : [right, left];
      currentHash = keccak256(encodePacked(['bytes32', 'bytes32'], pair));
    }

    proofs[address.toLowerCase()] = proof;
  }

  return { root, proofs, claims: leaves };
}

/**
 * Format token amount for display
 */
export function formatTokenAmount(amount, decimals = 18, maxDecimals = 4) {
  const value = Number(amount) / 10 ** decimals;
  if (value === 0) return '0';
  if (value < 0.0001) return '<0.0001';
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/**
 * Parse token amount from string to bigint
 */
export function parseTokenAmount(amount, decimals = 18) {
  const [whole, fraction = ''] = amount.split('.');
  const paddedFraction = fraction.padEnd(decimals, '0').slice(0, decimals);
  return BigInt(whole + paddedFraction);
}

/**
 * Shorten address for display
 */
export function shortenAddress(address, chars = 4) {
  if (!address) return '';
  return `${address.slice(0, chars + 2)}...${address.slice(-chars)}`;
}
