import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePrivy } from '@privy-io/react-auth';
import { formatTokenAmount } from '../utils/merkle';
import { CountdownTimer } from './CountdownTimer';
import { CHAIN_INFO } from '../config/privy';

// Demo allocation data - in production, fetch this from your API/database
const DEMO_ALLOCATIONS = {
  // Add test addresses here with their allocations
  '0x1234567890123456789012345678901234567890': {
    amount: 1000000000000000000000n, // 1000 tokens
    proof: [
      '0x1234567890123456789012345678901234567890123456789012345678901234',
      '0x1234567890123456789012345678901234567890123456789012345678901234',
    ],
  },
};

export function ClaimCard({
  address,
  chainId,
  contractState,
  userState,
  loading,
  error,
  onClaim,
  checkCanClaim,
}) {
  const { login } = usePrivy();
  const [allocation, setAllocation] = useState(null);
  const [claimStatus, setClaimStatus] = useState('idle'); // idle, checking, eligible, ineligible, claiming, success, error
  const [txHash, setTxHash] = useState(null);

  const now = Math.floor(Date.now() / 1000);
  const isBeforeStart = contractState.claimStartTime && now < contractState.claimStartTime;
  const isAfterEnd = contractState.claimEndTime && now > contractState.claimEndTime;
  const isClaimWindowOpen = !isBeforeStart && !isAfterEnd;
  const chainInfo = CHAIN_INFO[chainId] || {};

  // Check allocation when address changes
  useEffect(() => {
    async function checkAllocation() {
      if (!address) {
        setAllocation(null);
        setClaimStatus('idle');
        return;
      }

      setClaimStatus('checking');

      // In production, fetch from your API
      // const response = await fetch(`/api/allocation/${address}`);
      // const data = await response.json();

      // Demo: check hardcoded allocations
      const userAllocation = DEMO_ALLOCATIONS[address.toLowerCase()];

      if (userAllocation) {
        setAllocation(userAllocation);

        // Verify on-chain
        const canClaim = await checkCanClaim(userAllocation.amount, userAllocation.proof);
        setClaimStatus(canClaim ? 'eligible' : userState.hasClaimed ? 'claimed' : 'ineligible');
      } else {
        setAllocation(null);
        setClaimStatus('ineligible');
      }
    }

    checkAllocation();
  }, [address, checkCanClaim, userState.hasClaimed]);

  // Handle claim
  async function handleClaim() {
    if (!allocation || claimStatus !== 'eligible') return;

    setClaimStatus('claiming');

    try {
      const result = await onClaim(allocation.amount, allocation.proof);
      setTxHash(result.hash);
      setClaimStatus('success');
    } catch (err) {
      console.error('Claim failed:', err);
      setClaimStatus('error');
    }
  }

  // Render content based on state
  function renderContent() {
    // Not connected
    if (!address) {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-slate-dark/50 flex items-center justify-center">
            <svg
              className="w-10 h-10 text-ghost"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
              />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">
            Connect Your Wallet
          </h3>
          <p className="text-ghost mb-6">
            Connect your wallet to check your token allocation
          </p>
          <motion.button
            onClick={login}
            className="btn-primary"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Connect Wallet
          </motion.button>
        </motion.div>
      );
    }

    // Loading
    if (loading.contract || claimStatus === 'checking') {
      return (
        <motion.div
          className="text-center py-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="relative w-16 h-16 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full border-2 border-neon-cyan/20" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-neon-cyan animate-spin" />
          </div>
          <p className="text-ghost">Checking eligibility...</p>
        </motion.div>
      );
    }

    // Contract paused
    if (contractState.paused) {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-500/10 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-yellow-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">
            Claims Paused
          </h3>
          <p className="text-ghost">
            Token claims are temporarily paused. Please check back later.
          </p>
        </motion.div>
      );
    }

    // Before claim window
    if (isBeforeStart) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <CountdownTimer
            targetTime={contractState.claimStartTime}
            label="Claim Opens In"
          />
        </motion.div>
      );
    }

    // After claim window
    if (isAfterEnd) {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">
            Claim Period Ended
          </h3>
          <p className="text-ghost">
            The claim window has closed. Unclaimed tokens have been returned.
          </p>
        </motion.div>
      );
    }

    // Already claimed / Success
    if (userState.hasClaimed || claimStatus === 'success') {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
        >
          <motion.div
            className="w-20 h-20 mx-auto mb-6 rounded-full bg-neon-cyan/10 flex items-center justify-center"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.6 }}
          >
            <svg
              className="w-10 h-10 text-neon-cyan"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </motion.div>
          <h3 className="text-2xl font-display font-semibold mb-2 gradient-text">
            Tokens Claimed!
          </h3>
          <p className="text-ghost mb-4">
            You have successfully claimed your tokens
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-dark/50 border border-neon-cyan/20">
            <span className="text-2xl font-mono font-bold text-white">
              {formatTokenAmount(
                userState.claimedAmount || allocation?.amount || 0n,
                contractState.tokenDecimals
              )}
            </span>
            <span className="text-neon-cyan font-semibold">
              {contractState.tokenSymbol}
            </span>
          </div>
          {txHash && (
            <motion.a
              href={`${chainInfo.explorer}/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2 text-sm text-ghost hover:text-neon-cyan transition-colors"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              View transaction
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                />
              </svg>
            </motion.a>
          )}
        </motion.div>
      );
    }

    // Not eligible
    if (claimStatus === 'ineligible' || !allocation) {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-dark/50 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-ghost"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
              />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">
            Not Eligible
          </h3>
          <p className="text-ghost">
            This wallet is not eligible for the token claim
          </p>
        </motion.div>
      );
    }

    // Eligible - show claim UI
    if (claimStatus === 'eligible' && allocation) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="text-center mb-8">
            <p className="text-ghost text-sm uppercase tracking-wider mb-2">
              Your Allocation
            </p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-5xl md:text-6xl font-mono font-bold gradient-text">
                {formatTokenAmount(allocation.amount, contractState.tokenDecimals)}
              </span>
              <span className="text-2xl text-neon-cyan font-semibold">
                {contractState.tokenSymbol}
              </span>
            </div>
          </div>

          {/* Claim window countdown */}
          {contractState.claimEndTime && (
            <div className="mb-8">
              <CountdownTimer
                targetTime={contractState.claimEndTime}
                label="Claim Ends In"
              />
            </div>
          )}

          {/* Claim button */}
          <motion.button
            onClick={handleClaim}
            disabled={loading.claiming}
            className="w-full btn-primary text-lg py-5 flex items-center justify-center gap-3"
            whileHover={{ scale: loading.claiming ? 1 : 1.02 }}
            whileTap={{ scale: loading.claiming ? 1 : 0.98 }}
          >
            {loading.claiming ? (
              <>
                <div className="w-5 h-5 border-2 border-void/30 border-t-void rounded-full animate-spin" />
                Claiming...
              </>
            ) : (
              <>
                Claim Tokens
                <svg
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </>
            )}
          </motion.button>
        </motion.div>
      );
    }

    // Error state
    if (claimStatus === 'error') {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <svg
              className="w-8 h-8 text-red-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </div>
          <h3 className="text-xl font-display font-semibold mb-2">
            Claim Failed
          </h3>
          <p className="text-ghost mb-4">{error || 'Something went wrong'}</p>
          <motion.button
            onClick={() => setClaimStatus('eligible')}
            className="btn-secondary"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            Try Again
          </motion.button>
        </motion.div>
      );
    }

    return null;
  }

  return (
    <motion.div
      className="border-gradient p-8 md:p-10"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
    >
      <AnimatePresence mode="wait">{renderContent()}</AnimatePresence>
    </motion.div>
  );
}
