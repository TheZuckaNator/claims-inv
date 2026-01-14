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
            {/* Rebel tag */}
            <motion.div
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-mph-dark border border-mph-green/30 mb-6"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <span className="w-2 h-2 rounded-full bg-mph-green animate-pulse" />
              <span className="text-sm font-display text-mph-green tracking-wider">
                DEF3ND • REB3L
              </span>
            </motion.div>

            <h1 className="text-5xl md:text-6xl lg:text-7xl font-display mb-4 tracking-wider">
              <span className="text-white">CLAIM YOUR</span>
              <br />
              <span className="text-mph-green text-glow-green">$KARROTS</span>
            </h1>

            <p className="text-ghost text-lg max-w-md mx-auto font-body">
              The rebellion is here. Connect your wallet to claim your allocation 
              and join the Hooligans.
            </p>

            {/* Decorative carrots */}
            <motion.div 
              className="flex justify-center gap-2 mt-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              {['🥕', '🥕', '🥕'].map((carrot, i) => (
                <motion.span
                  key={i}
                  className="text-2xl"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ 
                    duration: 1.5, 
                    repeat: Infinity, 
                    delay: i * 0.2,
                    ease: 'easeInOut'
                  }}
                >
                  {carrot}
                </motion.span>
              ))}
            </motion.div>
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
              className="mt-6 p-4 rounded-lg bg-mph-pink/10 border border-mph-pink/20 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-mph-pink text-sm">{error}</p>
            </motion.div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 py-4 text-center">
        <p className="text-ghost/50 text-sm font-display tracking-wider">
          MY PET HOOLIGAN • AMGI STUDIOS
        </p>
      </footer>
    </div>
  );
}

export default App;