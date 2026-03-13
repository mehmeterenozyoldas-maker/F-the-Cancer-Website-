/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Canvas } from '@react-three/fiber';
import { OrthographicCamera } from '@react-three/drei';
import { useFaceTracker } from './useFaceTracker';
import { FractalCanvas } from './FractalCanvas';
import { HUD } from './HUD';
import { useEffect, useState } from 'react';
import { trackerState } from './store';
import { motion, AnimatePresence } from 'framer-motion';

export default function App() {
  const [hasStarted, setHasStarted] = useState(false);
  const videoRef = useFaceTracker(hasStarted);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!hasStarted) return;
    
    const interval = setInterval(() => {
      if (trackerState.isTracking) {
        setIsReady(true);
        clearInterval(interval);
      } else if (trackerState.status === 'LINK FAILED') {
        // Stop waiting if it failed
        clearInterval(interval);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [hasStarted]);

  // Force re-render if status is LINK FAILED to show error
  const [hasError, setHasError] = useState(false);
  useEffect(() => {
    const interval = setInterval(() => {
      if (trackerState.status === 'LINK FAILED' && !hasError) {
        setHasError(true);
      }
    }, 500);
    return () => clearInterval(interval);
  }, [hasError]);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden cursor-none font-sans">
      <AnimatePresence>
        {(!isReady && !hasError) && (
          <motion.div 
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
            className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black/95 cursor-auto"
          >
            {!hasStarted ? (
              <motion.button 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 2 }}
                onClick={() => setHasStarted(true)}
                className="group flex flex-col items-center gap-6 cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center group-hover:scale-110 group-hover:border-white/50 transition-all duration-500">
                  <div className="w-1.5 h-1.5 bg-white/50 rounded-full group-hover:bg-white transition-colors" />
                </div>
                <span className="font-mono text-[10px] tracking-[0.3em] text-white/50 group-hover:text-white/90 transition-colors uppercase">
                  Begin Calibration
                </span>
              </motion.button>
            ) : (
              <div className="flex flex-col items-center gap-6">
                <div className="w-12 h-12 rounded-full border border-white/20 border-t-white/80 animate-spin" />
                <span className="font-mono text-[10px] tracking-[0.3em] text-white/50 uppercase">
                  Establishing Neural Link
                </span>
              </div>
            )}
          </motion.div>
        )}
        {hasError && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-black/95 cursor-auto"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="w-12 h-12 rounded-full border border-rose-500/20 flex items-center justify-center">
                <div className="w-1.5 h-1.5 bg-rose-500 rounded-full" />
              </div>
              <span className="font-mono text-[10px] tracking-[0.3em] text-rose-500/80 uppercase">
                Sensor Link Failed
              </span>
              <span className="font-mono text-[8px] tracking-widest text-white/30 uppercase mt-4">
                Please allow camera access
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <HUD />

      <video 
        ref={videoRef} 
        className="hidden" 
        playsInline 
        muted 
      />

      <Canvas 
        gl={{ antialias: false, powerPreference: "high-performance" }}
        dpr={[1, 2]}
      >
        <OrthographicCamera makeDefault position={[0, 0, 1]} args={[-1, 1, 1, -1, 0.1, 10]} />
        <FractalCanvas />
      </Canvas>
    </div>
  );
}
