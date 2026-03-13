import { useEffect, useState } from 'react';
import { trackerState } from './store';
import { motion } from 'framer-motion';

export function HUD() {
  const [data, setData] = useState({ entropy: 0, intensity: 0, rotation: 0, status: 'BOOTING...' });

  useEffect(() => {
    let frameId: number;
    function update() {
      setData({
        entropy: trackerState.entropy,
        intensity: trackerState.intensity,
        rotation: trackerState.rotation,
        status: trackerState.status
      });
      frameId = requestAnimationFrame(update);
    }
    update();
    return () => cancelAnimationFrame(frameId);
  }, []);

  return (
    <div className="absolute inset-0 pointer-events-none p-6 md:p-12 flex flex-col justify-between z-10 text-[#e5e5e5]">
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <motion.h1 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="font-serif text-3xl md:text-4xl font-light tracking-wide text-white"
          >
            Somatic Manifold <span className="text-white/30">//</span> Taijitu
          </motion.h1>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1.5, delay: 0.5 }}
            className="font-mono text-[10px] tracking-[0.2em] uppercase text-white/50"
          >
            Phase Space Visualization // Yin-Yang Resonance
          </motion.div>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 0.8 }}
          className="flex flex-col items-end gap-2"
        >
          <div className="flex items-center gap-3">
            <div className={`w-1.5 h-1.5 rounded-full ${data.status === 'TRACKING' ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
            <span className="font-mono text-[10px] tracking-widest uppercase text-white/70">
              {data.status}
            </span>
          </div>
          <div className="font-mono text-[10px] tracking-widest text-white/40">
            {new Date().toISOString().split('T')[1].slice(0, -1)} Z
          </div>
        </motion.div>
      </div>

      {/* Center Reticle */}
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 2, delay: 1 }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border-[0.5px] border-white/5 rounded-full flex items-center justify-center"
      >
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 120, ease: "linear" }}
          className="w-[300px] h-[300px] border-[0.5px] border-white/10 rounded-full flex items-center justify-center"
        >
            <div className="relative w-12 h-12 flex items-center justify-center">
                <div className="absolute top-0 left-1/2 w-[1px] h-2 bg-white/40 -translate-x-1/2" />
                <div className="absolute bottom-0 left-1/2 w-[1px] h-2 bg-white/40 -translate-x-1/2" />
                <div className="absolute left-0 top-1/2 w-2 h-[1px] bg-white/40 -translate-y-1/2" />
                <div className="absolute right-0 top-1/2 w-2 h-[1px] bg-white/40 -translate-y-1/2" />
                
                {/* Yin Yang Core Indicator */}
                <motion.div
                  className="absolute w-16 h-16"
                  animate={{ 
                    scale: [1, 1.08, 1],
                    opacity: [0.5, 1, 0.5]
                  }}
                  transition={{ 
                    repeat: Infinity, 
                    duration: 4, 
                    ease: "easeInOut" 
                  }}
                >
                  <motion.div 
                    className="absolute inset-0 rounded-full border border-white/20 shadow-[0_0_15px_rgba(255,255,255,0.05)]"
                    animate={{ rotate: data.rotation * (180/Math.PI) * 2 }}
                    transition={{ type: "tween", ease: "linear", duration: 0.1 }}
                  >
                    <div className="absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-black border border-white/40 rounded-full" />
                  </motion.div>
                </motion.div>
            </div>
        </motion.div>
      </motion.div>

      {/* Bottom Bar */}
      <div className="flex justify-between items-end">
        {/* Data Matrix */}
        <motion.div 
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                delayChildren: 1.2,
                staggerChildren: 0.2
              }
            }
          }}
          className="flex gap-8 font-mono text-[10px] tracking-widest"
        >
          <motion.div 
            variants={{
              hidden: { opacity: 0, y: 10 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
            }}
            className="flex flex-col gap-2"
          >
            <span className="text-white/40 uppercase">Kinetic Entropy</span>
            <span className="text-white text-xs">{data.entropy.toFixed(4)}</span>
            <div className="w-24 h-[1px] bg-white/10 mt-1">
              <div className="h-full bg-white/60 transition-all duration-75" style={{ width: `${Math.min(data.entropy * 100, 100)}%` }} />
            </div>
          </motion.div>
          <motion.div 
            variants={{
              hidden: { opacity: 0, y: 10 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
            }}
            className="flex flex-col gap-2"
          >
            <span className="text-white/40 uppercase">Void Resonance</span>
            <span className="text-white text-xs">{data.intensity.toFixed(4)}</span>
            <div className="w-24 h-[1px] bg-white/10 mt-1">
              <div className="h-full bg-white/60 transition-all duration-75" style={{ width: `${Math.min(data.intensity * 100, 100)}%` }} />
            </div>
          </motion.div>
          <motion.div 
            variants={{
              hidden: { opacity: 0, y: 10 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
            }}
            className="flex flex-col gap-2"
          >
            <span className="text-white/40 uppercase">Taijitu Balance</span>
            <span className="text-white text-xs">{(data.rotation * (180/Math.PI)).toFixed(2)}°</span>
            <div className="w-24 h-[1px] bg-white/10 mt-1 relative overflow-hidden">
                <div className="absolute top-0 h-full w-[2px] bg-white/60 transition-all duration-75" style={{ left: `${50 + (data.rotation * 20)}%` }} />
            </div>
          </motion.div>
        </motion.div>

        {/* Legend */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, delay: 1.5 }}
          className="hidden md:flex flex-col gap-2 text-right font-mono text-[9px] tracking-[0.2em] text-white/30 uppercase"
        >
          <p>Motion → Structural Complexity</p>
          <p>Rotation → Duality Balance</p>
          <p>Aperture → Singularity Convergence</p>
        </motion.div>
      </div>
    </div>
  );
}
