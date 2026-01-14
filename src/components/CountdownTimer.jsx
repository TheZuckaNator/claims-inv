import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

function TimeUnit({ value, label }) {
  return (
    <div className="flex flex-col items-center">
      <motion.div
        className="relative"
        key={value}
        initial={{ scale: 1.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="w-20 h-20 md:w-24 md:h-24 flex items-center justify-center rounded-xl bg-slate-dark/80 border border-white/5">
          <span className="font-mono text-3xl md:text-4xl font-bold gradient-text">
            {String(value).padStart(2, '0')}
          </span>
        </div>
        <div className="absolute inset-0 rounded-xl bg-neon-cyan/5 blur-xl -z-10" />
      </motion.div>
      <span className="mt-2 text-xs md:text-sm text-ghost uppercase tracking-wider">
        {label}
      </span>
    </div>
  );
}

export function CountdownTimer({ targetTime, label = 'Time Remaining' }) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    function calculateTimeLeft() {
      const now = Math.floor(Date.now() / 1000);
      const difference = targetTime - now;

      if (difference <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0 };
      }

      return {
        days: Math.floor(difference / (60 * 60 * 24)),
        hours: Math.floor((difference % (60 * 60 * 24)) / (60 * 60)),
        minutes: Math.floor((difference % (60 * 60)) / 60),
        seconds: difference % 60,
      };
    }

    setTimeLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, [targetTime]);

  return (
    <div className="text-center">
      <p className="text-ghost text-sm mb-4 uppercase tracking-wider">{label}</p>
      <div className="flex items-center justify-center gap-3 md:gap-4">
        <TimeUnit value={timeLeft.days} label="Days" />
        <span className="text-2xl text-ghost/50 mt-[-1.5rem]">:</span>
        <TimeUnit value={timeLeft.hours} label="Hours" />
        <span className="text-2xl text-ghost/50 mt-[-1.5rem]">:</span>
        <TimeUnit value={timeLeft.minutes} label="Mins" />
        <span className="text-2xl text-ghost/50 mt-[-1.5rem]">:</span>
        <TimeUnit value={timeLeft.seconds} label="Secs" />
      </div>
    </div>
  );
}
