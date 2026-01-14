import { motion } from 'framer-motion';
import { formatTokenAmount } from '../utils/merkle';

function StatItem({ label, value, delay = 0 }) {
  return (
    <motion.div
      className="text-center"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <p className="text-ghost text-xs uppercase tracking-widest mb-1 font-display">{label}</p>
      <p className="text-xl font-mono font-semibold text-mph-green">{value}</p>
    </motion.div>
  );
}

export function Stats({ contractState, loading }) {
  if (loading.contract) {
    return (
      <div className="flex justify-center gap-12 py-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="text-center">
            <div className="h-4 w-20 bg-mph-dark rounded animate-pulse mb-2" />
            <div className="h-8 w-24 bg-mph-dark rounded animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  const formatDate = (timestamp) => {
    if (!timestamp) return '—';
    return new Date(timestamp * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <motion.div
      className="flex justify-center gap-8 md:gap-16 py-8 border-t border-mph-green/10 mt-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <StatItem
        label="Total Claimed"
        value={`${formatTokenAmount(contractState.totalClaimed || 0n, contractState.tokenDecimals)} ${contractState.tokenSymbol}`}
        delay={0}
      />
      <StatItem
        label="Rebellion Started"
        value={formatDate(contractState.claimStartTime)}
        delay={0.1}
      />
      <StatItem
        label="Rebellion Ends"
        value={formatDate(contractState.claimEndTime)}
        delay={0.2}
      />
    </motion.div>
  );
}