import { useState, useEffect, useCallback } from 'react';
import { createPublicClient, createWalletClient, http, custom } from 'viem';
import { mainnet, sepolia, base, baseSepolia } from 'viem/chains';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import { MERKLE_CLAIM_ABI, ERC20_ABI, CONTRACT_ADDRESSES, DEFAULT_CHAIN_ID } from '../config/contracts';

// Chain configurations
const chains = {
  1: mainnet,
  11155111: sepolia,
  8453: base,
  84532: baseSepolia,
};

export function useMerkleClaim() {
  const { authenticated, ready } = usePrivy();
  const { wallets } = useWallets();

  const [chainId, setChainId] = useState(DEFAULT_CHAIN_ID);
  const [publicClient, setPublicClient] = useState(null);
  const [walletClient, setWalletClient] = useState(null);
  const [address, setAddress] = useState(null);

  // Contract state
  const [contractState, setContractState] = useState({
    claimStartTime: null,
    claimEndTime: null,
    merkleRoot: null,
    totalClaimed: null,
    paused: false,
    tokenSymbol: '',
    tokenDecimals: 18,
    tokenName: '',
  });

  // User state
  const [userState, setUserState] = useState({
    hasClaimed: false,
    claimedAmount: 0n,
    canClaim: false,
  });

  // Loading states
  const [loading, setLoading] = useState({
    contract: true,
    user: true,
    claiming: false,
  });

  const [error, setError] = useState(null);

  // Initialize clients when wallet connects
  useEffect(() => {
    async function initClients() {
      if (!ready || !authenticated || wallets.length === 0) {
        setPublicClient(null);
        setWalletClient(null);
        setAddress(null);
        return;
      }

      const wallet = wallets[0];
      const chain = chains[chainId] || sepolia;

      try {
        // Get provider from wallet
        const provider = await wallet.getEthereumProvider();

        // Create public client for reading
        const pubClient = createPublicClient({
          chain,
          transport: http(),
        });

        // Create wallet client for writing
        const walClient = createWalletClient({
          chain,
          transport: custom(provider),
        });

        setPublicClient(pubClient);
        setWalletClient(walClient);
        setAddress(wallet.address);

        // Try to get current chain from wallet
        const walletChainId = await provider.request({ method: 'eth_chainId' });
        const parsedChainId = parseInt(walletChainId, 16);
        if (parsedChainId !== chainId && chains[parsedChainId]) {
          setChainId(parsedChainId);
        }
      } catch (err) {
        console.error('Error initializing clients:', err);
        setError('Failed to connect to wallet');
      }
    }

    initClients();
  }, [ready, authenticated, wallets, chainId]);

  // Fetch contract state
  const fetchContractState = useCallback(async () => {
    if (!publicClient) return;

    const addresses = CONTRACT_ADDRESSES[chainId];
    if (!addresses?.merkleClaim || addresses.merkleClaim === '0x0000000000000000000000000000000000000000') {
      setLoading((prev) => ({ ...prev, contract: false }));
      setError('Contract not deployed on this network');
      return;
    }

    setLoading((prev) => ({ ...prev, contract: true }));

    try {
      const [claimStartTime, claimEndTime, merkleRoot, totalClaimed, paused] = await Promise.all([
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'claimStartTime',
        }),
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'claimEndTime',
        }),
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'merkleRoot',
        }),
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'totalClaimed',
        }),
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'paused',
        }),
      ]);

      // Fetch token info
      let tokenSymbol = 'TOKEN';
      let tokenDecimals = 18;
      let tokenName = 'Token';

      if (addresses.token && addresses.token !== '0x0000000000000000000000000000000000000000') {
        try {
          [tokenName, tokenSymbol, tokenDecimals] = await Promise.all([
            publicClient.readContract({
              address: addresses.token,
              abi: ERC20_ABI,
              functionName: 'name',
            }),
            publicClient.readContract({
              address: addresses.token,
              abi: ERC20_ABI,
              functionName: 'symbol',
            }),
            publicClient.readContract({
              address: addresses.token,
              abi: ERC20_ABI,
              functionName: 'decimals',
            }),
          ]);
        } catch (e) {
          console.warn('Could not fetch token info:', e);
        }
      }

      setContractState({
        claimStartTime: Number(claimStartTime),
        claimEndTime: Number(claimEndTime),
        merkleRoot,
        totalClaimed,
        paused,
        tokenSymbol,
        tokenDecimals,
        tokenName,
      });

      setError(null);
    } catch (err) {
      console.error('Error fetching contract state:', err);
      setError('Failed to fetch contract data');
    } finally {
      setLoading((prev) => ({ ...prev, contract: false }));
    }
  }, [publicClient, chainId]);

  // Fetch user state
  const fetchUserState = useCallback(async () => {
    if (!publicClient || !address) {
      setLoading((prev) => ({ ...prev, user: false }));
      return;
    }

    const addresses = CONTRACT_ADDRESSES[chainId];
    if (!addresses?.merkleClaim || addresses.merkleClaim === '0x0000000000000000000000000000000000000000') {
      setLoading((prev) => ({ ...prev, user: false }));
      return;
    }

    setLoading((prev) => ({ ...prev, user: true }));

    try {
      const [hasClaimed, claimedAmount] = await Promise.all([
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'hasClaimed',
          args: [address],
        }),
        publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'claimedAmount',
          args: [address],
        }),
      ]);

      setUserState({
        hasClaimed,
        claimedAmount,
        canClaim: false, // Will be updated when proof is checked
      });
    } catch (err) {
      console.error('Error fetching user state:', err);
    } finally {
      setLoading((prev) => ({ ...prev, user: false }));
    }
  }, [publicClient, address, chainId]);

  // Check if user can claim with given proof
  const checkCanClaim = useCallback(
    async (amount, proof) => {
      if (!publicClient || !address) return false;

      const addresses = CONTRACT_ADDRESSES[chainId];
      if (!addresses?.merkleClaim) return false;

      try {
        const canClaim = await publicClient.readContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'canClaim',
          args: [address, amount, proof],
        });

        setUserState((prev) => ({ ...prev, canClaim }));
        return canClaim;
      } catch (err) {
        console.error('Error checking claim eligibility:', err);
        return false;
      }
    },
    [publicClient, address, chainId]
  );

  // Execute claim
  const claim = useCallback(
    async (amount, proof) => {
      if (!walletClient || !address) {
        throw new Error('Wallet not connected');
      }

      const addresses = CONTRACT_ADDRESSES[chainId];
      if (!addresses?.merkleClaim) {
        throw new Error('Contract not configured');
      }

      setLoading((prev) => ({ ...prev, claiming: true }));
      setError(null);

      try {
        // Simulate the transaction first
        const { request } = await publicClient.simulateContract({
          address: addresses.merkleClaim,
          abi: MERKLE_CLAIM_ABI,
          functionName: 'claim',
          args: [amount, proof],
          account: address,
        });

        // Send the transaction
        const hash = await walletClient.writeContract(request);

        // Wait for confirmation
        const receipt = await publicClient.waitForTransactionReceipt({ hash });

        // Refresh state
        await Promise.all([fetchContractState(), fetchUserState()]);

        return { hash, receipt };
      } catch (err) {
        console.error('Claim error:', err);

        // Parse error message
        let errorMessage = 'Claim failed';
        if (err.message?.includes('AlreadyClaimed')) {
          errorMessage = 'You have already claimed your tokens';
        } else if (err.message?.includes('ClaimWindowNotOpen')) {
          errorMessage = 'Claim window is not open yet';
        } else if (err.message?.includes('ClaimWindowEnded')) {
          errorMessage = 'Claim window has ended';
        } else if (err.message?.includes('InvalidProof')) {
          errorMessage = 'Invalid merkle proof';
        } else if (err.message?.includes('User rejected')) {
          errorMessage = 'Transaction rejected by user';
        }

        setError(errorMessage);
        throw new Error(errorMessage);
      } finally {
        setLoading((prev) => ({ ...prev, claiming: false }));
      }
    },
    [walletClient, publicClient, address, chainId, fetchContractState, fetchUserState]
  );

  // Switch chain
  const switchChain = useCallback(
    async (newChainId) => {
      if (!wallets.length) return;

      const wallet = wallets[0];
      try {
        await wallet.switchChain(newChainId);
        setChainId(newChainId);
      } catch (err) {
        console.error('Error switching chain:', err);
        setError('Failed to switch network');
      }
    },
    [wallets]
  );

  // Auto-fetch on mount and when dependencies change
  useEffect(() => {
    fetchContractState();
  }, [fetchContractState]);

  useEffect(() => {
    fetchUserState();
  }, [fetchUserState]);

  return {
    // Connection state
    address,
    chainId,
    isConnected: authenticated && address,
    isReady: ready,

    // Contract state
    contractState,
    userState,

    // Loading states
    loading,
    error,

    // Actions
    claim,
    checkCanClaim,
    switchChain,
    refetch: () => Promise.all([fetchContractState(), fetchUserState()]),
  };
}
