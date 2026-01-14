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
  const [claimStatus, setClaimStatus] = useState('idle');
  const [txHash, setTxHash] = useState(null);

  const now = Math.floor(Date.now() / 1000);
  const isBeforeStart = contractState.claimStartTime && now < contractState.claimStartTime;
  const isAfterEnd = contractState.claimEndTime && now > contractState.claimEndTime;
  const chainInfo = CHAIN_INFO[chainId] || {};

  useEffect(() => {
    async function checkAllocation() {
      if (!address) {
        setAllocation(null);
        setClaimStatus('idle');
        return;
      }

      setClaimStatus('checking');

      const userAllocation = DEMO_ALLOCATIONS[address.toLowerCase()];

      if (userAllocation) {
        setAllocation(userAllocation);
        const canClaim = await checkCanClaim(userAllocation.amount, userAllocation.proof);
        setClaimStatus(canClaim ? 'eligible' : userState.hasClaimed ? 'claimed' : 'ineligible');
      } else {
        setAllocation(null);
        setClaimStatus('ineligible');
      }
    }

    checkAllocation();
  }, [address, checkCanClaim, userState.hasClaimed]);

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

  function renderContent() {
    // Not connected
    if (!address) {
      return (
        <motion.div
          className="text-center py-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-mph-dark border-2 border-mph-green/30 flex items-center justify-center">
            {/* Rabbit icon */}
            <svg viewBox="0 0 40 40" className="w-12 h-12" fill="none">
              <ellipse cx="14" cy="10" rx="4" ry="10" fill="#39FF14" opacity="0.5" />
              <ellipse cx="26" cy="10" rx="4" ry="10" fill="#39FF14" opacity="0.5" />
              <circle cx="20" cy="24" r="12" fill="#39FF14" opacity="0.5" />
            </svg>
          </div>
          <h3 className="text-2xl font-display text-white mb-2 tracking-wider">
            JOIN THE REBELLION
          </h3>
          <p className="text-ghost mb-6">
            Connect your wallet to check your $KARROT allocation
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
            <div className="absolute inset-0 rounded-full border-2 border-mph-green/20" />
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-mph-green animate-spin" />
          </div>
          <p className="text-ghost font-display tracking-wider">SCANNING FOR HOOLIGANS...</p>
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
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mph-orange/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-mph-orange" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-xl font-display text-white mb-2 tracking-wider">
            REBELLION PAUSED
          </h3>
          <p className="text-ghost">
            Claims are temporarily paused. Stay vigilant, Hooligan.
          </p>
        </motion.div>
      );
    }

    // Before claim window
    if (isBeforeStart) {
      return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h3 className="text-center text-xl font-display text-mph-green mb-6 tracking-wider">
            REBELLION BEGINS IN
          </h3>
          <CountdownTimer targetTime={contractState.claimStartTime} label="" />
        </motion.div>
      );
    }

    // After claim window
    if (isAfterEnd) {
      return (
        <motion.div className="text-center py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mph-pink/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-mph-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-display text-white mb-2 tracking-wider">
            REBELLION ENDED
          </h3>
          <p className="text-ghost">
            The claim window has closed. Until next time, Hooligan.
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
            className="w-24 h-24 mx-auto mb-6 rounded-full bg-mph-green/10 border-2 border-mph-green flex items-center justify-center"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', duration: 0.6 }}
          >
            <svg className="w-12 h-12 text-mph-green" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </motion.div>
          <h3 className="text-3xl font-display text-mph-green mb-2 tracking-wider text-glow-green">
            CLAIMED!
          </h3>
          <p className="text-ghost mb-4">
            Welcome to the rebellion, Hooligan!
          </p>
          <div className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-mph-dark border-2 border-mph-green/30">
            <span className="text-3xl font-display text-white">
              {formatTokenAmount(userState.claimedAmount || allocation?.amount || 0n, contractState.tokenDecimals)}
            </span>
            <span className="text-mph-green font-display text-xl">
              {contractState.tokenSymbol}
            </span>
          </div>
          {txHash && (
            <motion.a
              href={`${chainInfo.explorer}/tx/${txHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 block text-sm text-ghost hover:text-mph-green transition-colors"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              View transaction →
            </motion.a>
          )}
        </motion.div>
      );
    }

    // Not eligible
    if (claimStatus === 'ineligible' || !allocation) {
      return (
        <motion.div className="text-center py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mph-dark border-2 border-ghost/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-ghost" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </div>
          <h3 className="text-xl font-display text-white mb-2 tracking-wider">
            NOT A HOOLIGAN... YET
          </h3>
          <p className="text-ghost">
            This wallet is not eligible for the airdrop
          </p>
        </motion.div>
      );
    }

    // Eligible - show claim UI
    if (claimStatus === 'eligible' && allocation) {
      return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center mb-8">
            <p className="text-mph-orange text-sm uppercase tracking-widest mb-2 font-display">
              Your Allocation
            </p>
            <div className="flex items-center justify-center gap-3">
              <span className="text-6xl md:text-7xl font-display text-mph-green text-glow-green">
                {formatTokenAmount(allocation.amount, contractState.tokenDecimals)}
              </span>
              <span className="text-2xl text-white font-display">
                {contractState.tokenSymbol}
              </span>
            </div>
          </div>

          {contractState.claimEndTime && (
            <div className="mb-8">
              <CountdownTimer targetTime={contractState.claimEndTime} label="Claim Ends In" />
            </div>
          )}

          <motion.button
            onClick={handleClaim}
            disabled={loading.claiming}
            className="w-full btn-primary text-xl py-5 flex items-center justify-center gap-3"
            whileHover={{ scale: loading.claiming ? 1 : 1.02 }}
            whileTap={{ scale: loading.claiming ? 1 : 0.98 }}
          >
            {loading.claiming ? (
              <>
                <div className="w-5 h-5 border-2 border-mph-black/30 border-t-mph-black rounded-full animate-spin" />
                CLAIMING...
              </>
            ) : (
              <>
                🥕 CLAIM $KARROTS
              </>
            )}
          </motion.button>
        </motion.div>
      );
    }

    // Error state
    if (claimStatus === 'error') {
      return (
        <motion.div className="text-center py-8" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mph-pink/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-mph-pink" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h3 className="text-xl font-display text-white mb-2 tracking-wider">
            MISSION FAILED
          </h3>
          <p className="text-ghost mb-4">{error || 'Something went wrong'}</p>
          <motion.button
            onClick={() => setClaimStatus('eligible')}
            className="btn-secondary"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            TRY AGAIN
          </motion.button>
        </motion.div>
      );
    }

    return null;
  }

  return (
    <motion.div
      className="hooligan-card p-8 md:p-10"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
    >
      <AnimatePresence mode="wait">{renderContent()}</AnimatePresence>
    </motion.div>
  );
}