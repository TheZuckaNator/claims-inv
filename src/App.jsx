import { motion } from 'framer-motion';
import { AnimatedBackground } from './components/AnimatedBackground';
import { Header } from './components/Header';
import { ClaimCard } from './components/ClaimCard';
import { Stats } from './components/Stats';
import { useMerkleClaim } from './hooks/useMerkleClaim';

function App() {
  const {
    address,
    chainId,
    isConnected,
    contractState,
    userState,
    loading,
    error,
    claim,
    checkCanClaim,
    switchChain,
  } = useMerkleClaim();

  return (
    <div className="min-h-screen">
      <AnimatedBackground />
      
      <Header
        address={address}
        chainId={chainId}
        onSwitchChain={switchChain}
      />

      <main className="relative pt-32 pb-20 px-6">
        <div className="max-w-xl mx-auto">
          {/* Hero section */}
          <motion.div
            className="text-center mb-12"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/20 mb-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <span className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse" />
              <span className="text-sm font-medium text-neon-cyan">
                Token Airdrop Live
              </span>
            </motion.div>

            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-4">
              <span className="text-white">Claim Your</span>
              <br />
              <span className="gradient-text text-glow-cyan">
                {contractState.tokenSymbol || 'Token'} Tokens
              </span>
            </h1>

            <p className="text-ghost text-lg max-w-md mx-auto">
              Connect your wallet to check eligibility and claim your allocation
              from the Merkle airdrop.
            </p>
          </motion.div>

          {/* Claim card */}
          <ClaimCard
            address={address}
            chainId={chainId}
            contractState={contractState}
            userState={userState}
            loading={loading}
            error={error}
            onClaim={claim}
            checkCanClaim={checkCanClaim}
          />

          {/* Stats */}
          {isConnected && (
            <Stats contractState={contractState} loading={loading} />
          )}

          {/* Error display */}
          {error && !loading.claiming && (
            <motion.div
              className="mt-6 p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-red-400 text-sm">{error}</p>
            </motion.div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 py-4 text-center">
        <p className="text-ghost/50 text-sm">
          Powered by Merkle proof verification
        </p>
      </footer>
    </div>
  );
}

export default App;
