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
      <div className="glass border-b border-mph-green/10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <motion.div
              className="flex items-center gap-3"
              whileHover={{ scale: 1.02 }}
            >
              {/* Rabbit silhouette logo */}
              <div className="relative">
                <svg
                  viewBox="0 0 40 40"
                  className="w-10 h-10"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  {/* Rabbit ears */}
                  <ellipse cx="14" cy="10" rx="4" ry="10" fill="#39FF14" />
                  <ellipse cx="26" cy="10" rx="4" ry="10" fill="#39FF14" />
                  {/* Rabbit head */}
                  <circle cx="20" cy="24" r="12" fill="#39FF14" />
                  {/* Eyes */}
                  <circle cx="16" cy="22" r="2" fill="#0a0a0a" />
                  <circle cx="24" cy="22" r="2" fill="#0a0a0a" />
                  {/* Nose */}
                  <ellipse cx="20" cy="27" rx="1.5" ry="1" fill="#0a0a0a" />
                </svg>
                <div className="absolute inset-0 blur-lg bg-mph-green/30 -z-10" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-2xl text-mph-green tracking-wider">
                  HOOLIGAN
                </span>
                <span className="text-[10px] text-ghost uppercase tracking-[0.3em]">
                  Claim Portal
                </span>
              </div>
            </motion.div>

            {/* Right side */}
            <div className="flex items-center gap-4">
              {authenticated && address ? (
                <>
                  {/* Chain selector */}
                  <motion.button
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-mph-dark border border-mph-green/20 hover:border-mph-green/50 transition-colors"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      const newChain = chainId === 11155111 ? 1 : 11155111;
                      onSwitchChain?.(newChain);
                    }}
                  >
                    <span className="text-lg">{chainInfo.icon}</span>
                    <span className="text-sm font-medium text-ghost">
                      {chainInfo.name}
                    </span>
                  </motion.button>

                  {/* Address display */}
                  <motion.div
                    className="flex items-center gap-3 px-4 py-2 rounded-lg bg-mph-dark border border-mph-green/20"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                  >
                    <div className="w-2 h-2 rounded-full bg-mph-green animate-pulse" />
                    <span className="font-mono text-sm text-mph-green">
                      {shortenAddress(address)}
                    </span>
                  </motion.div>

                  {/* Logout */}
                  <motion.button
                    onClick={logout}
                    className="p-2 rounded-lg hover:bg-mph-green/10 transition-colors text-ghost hover:text-mph-green"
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