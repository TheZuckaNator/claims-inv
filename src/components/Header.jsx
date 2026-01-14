import { motion } from 'framer-motion';
import { usePrivy } from '@privy-io/react-auth';
import { CHAIN_INFO } from '../config/privy';
import { shortenAddress } from '../utils/merkle';

export function Header({ address, chainId, onSwitchChain }) {
  const { login, logout, authenticated } = usePrivy();

  const chainInfo = CHAIN_INFO[chainId] || { name: 'Unknown', icon: '?', color: '#888' };

  return (
    <motion.header
      className="fixed top-0 left-0 right-0 z-50"
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <div className="glass border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <motion.div
              className="flex items-center gap-3"
              whileHover={{ scale: 1.02 }}
            >
              <div className="relative">
                <svg
                  viewBox="0 0 40 40"
                  className="w-10 h-10"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00ffd5" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <polygon
                    points="20,4 36,36 4,36"
                    fill="none"
                    stroke="url(#logoGrad)"
                    strokeWidth="2.5"
                  />
                  <circle cx="20" cy="22" r="5" fill="url(#logoGrad)" />
                </svg>
                <div className="absolute inset-0 blur-lg bg-neon-cyan/20 -z-10" />
              </div>
              <span className="font-display font-semibold text-xl gradient-text">
                TokenClaim
              </span>
            </motion.div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {authenticated && address ? (
                <>
                  {/* Chain selector */}
                  <motion.button
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-dark/50 border border-white/5 hover:border-neon-cyan/30 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      // Simple chain toggle for demo
                      const newChain = chainId === 11155111 ? 1 : 11155111;
                      onSwitchChain?.(newChain);
                    }}
                  >
                    <span className="text-lg">{chainInfo.icon}</span>
                    <span className="text-sm font-medium text-ghost">
                      {chainInfo.name}
                    </span>
                    <svg
                      className="w-4 h-4 text-ghost"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </motion.button>

                  {/* Address display */}
                  <motion.div
                    className="flex items-center gap-3 px-4 py-2 rounded-lg bg-slate-dark/50 border border-white/5"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="w-2 h-2 rounded-full bg-neon-cyan animate-pulse" />
                    <span className="font-mono text-sm text-white/80">
                      {shortenAddress(address)}
                    </span>
                  </motion.div>

                  {/* Logout */}
                  <motion.button
                    onClick={logout}
                    className="p-2 rounded-lg hover:bg-white/5 transition-colors text-ghost hover:text-white"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    title="Disconnect"
                  >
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
                        d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                      />
                    </svg>
                  </motion.button>
                </>
              ) : (
                <motion.button
                  onClick={login}
                  className="btn-primary text-sm"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Connect Wallet
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
