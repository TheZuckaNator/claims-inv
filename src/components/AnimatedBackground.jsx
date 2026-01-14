import { motion } from 'framer-motion';

export function AnimatedBackground() {
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden">
      {/* Base black */}
      <div className="absolute inset-0 bg-mph-black" />
      
      {/* Spray dots pattern */}
      <div className="absolute inset-0 spray-dots" />
      
      {/* Neon green glow orb */}
      <motion.div
        className="absolute -top-1/4 -left-1/4 w-[600px] h-[600px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(57, 255, 20, 0.15) 0%, transparent 60%)',
        }}
        animate={{
          x: [0, 50, 0],
          y: [0, 30, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      
      {/* Orange accent orb */}
      <motion.div
        className="absolute -bottom-1/4 -right-1/4 w-[500px] h-[500px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255, 107, 0, 0.1) 0%, transparent 60%)',
        }}
        animate={{
          x: [0, -40, 0],
          y: [0, -30, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Pink accent */}
      <motion.div
        className="absolute top-1/2 left-1/2 w-[300px] h-[300px] rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(255, 45, 146, 0.08) 0%, transparent 60%)',
        }}
        animate={{
          x: [0, 60, -40, 0],
          y: [0, -40, 30, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* Floating spray particles */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 rounded-full"
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: i % 3 === 0 ? '#39FF14' : i % 3 === 1 ? '#FF6B00' : '#FF2D92',
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [0.2, 0.6, 0.2],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 3 + Math.random() * 3,
            repeat: Infinity,
            delay: Math.random() * 4,
            ease: 'easeInOut',
          }}
        />
      ))}

      {/* Graffiti drip lines */}
      <div className="absolute top-0 left-[10%] w-1 h-32 bg-gradient-to-b from-mph-green/30 to-transparent" />
      <div className="absolute top-0 left-[25%] w-0.5 h-20 bg-gradient-to-b from-mph-orange/20 to-transparent" />
      <div className="absolute top-0 right-[15%] w-1 h-24 bg-gradient-to-b from-mph-pink/20 to-transparent" />
      <div className="absolute top-0 right-[30%] w-0.5 h-16 bg-gradient-to-b from-mph-green/20 to-transparent" />

      {/* Noise overlay */}
      <div className="absolute inset-0 noise-overlay pointer-events-none" />
    </div>
  );
}