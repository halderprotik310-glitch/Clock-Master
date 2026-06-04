import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Flag, Timer as TimerIcon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playBeepSound } from "../utils/audioEngine";

export default function Stopwatch() {
  const [isRunning, setIsRunning] = useState(false);
  const [time, setTime] = useState(0); // time in milliseconds
  const [laps, setLaps] = useState<number[]>([]);
  
  const incrementRef = useRef<any>(null);
  const startTimeRef = useRef<number>(0);
  const accumulatedTimeRef = useRef<number>(0);

  useEffect(() => {
    if (isRunning) {
      startTimeRef.current = Date.now() - accumulatedTimeRef.current;
      incrementRef.current = setInterval(() => {
        const delta = Date.now() - startTimeRef.current;
        setTime(delta);
      }, 10);
    } else {
      if (incrementRef.current) {
        clearInterval(incrementRef.current);
        accumulatedTimeRef.current = time;
      }
    }

    return () => {
      if (incrementRef.current) {
        clearInterval(incrementRef.current);
      }
    };
  }, [isRunning]);

  const handleStartPause = () => {
    playBeepSound();
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    playBeepSound();
    setIsRunning(false);
    setTime(0);
    accumulatedTimeRef.current = 0;
    setLaps([]);
  };

  const handleLap = () => {
    if (!isRunning) return;
    playBeepSound();
    // Record current cumulative stopwatch reading
    setLaps([time, ...laps]);
  };

  // Helper selectors for formatting time
  const formatTimeParts = (ms: number) => {
    const min = Math.floor(ms / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    const centi = Math.floor((ms % 1000) / 10);

    const minStr = min.toString().padStart(2, "0");
    const secStr = sec.toString().padStart(2, "0");
    const centiStr = centi.toString().padStart(2, "0");

    return { minStr, secStr, centiStr };
  };

  const { minStr, secStr, centiStr } = formatTimeParts(time);

  // Sweep angle calculated from elapsed milliseconds (60s rotation)
  const sweepAngle = ((time % 60000) / 60000) * 360;

  return (
    <div id="stopwatch_container" className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-wide text-white glow-pink">Stopwatch (স্টপওয়াচ)</h2>
        <p className="text-xs text-gray-400">High-precision milliseconds lap chronometer</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Side: Glowing Chronograph Ring Face */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-64 h-64 md:w-72 md:h-72 rounded-full border border-slate-800/80 bg-slate-950/40 flex items-center justify-center glow-ring shadow-2xl transition-all">
            {/* Visual ticking notch decorations */}
            <div className="absolute inset-2 rounded-full border border-slate-800 border-dashed animate-spin-slow opacity-20 pointer-events-none" />
            
            {/* Sweeper Dial Hand */}
            <div
              className="absolute top-4 bottom-1/2 left-1/2 w-0.5 bg-gradient-to-t from-pink-500 to-rose-600 rounded-full origin-bottom -translate-x-1/2 z-10"
              style={{
                transform: `rotate(${sweepAngle}deg)`,
                boxShadow: "0 0 10px rgba(244, 63, 94, 0.4)",
              }}
            />

            {/* Dial Center */}
            <div className="w-3.5 h-3.5 rounded-full bg-slate-950 border-2 border-pink-500 z-20" />

            {/* Numeric Digital Reading inside the wheel */}
            <div className="absolute flex flex-col items-center justify-center pointer-events-none select-none z-10 bg-slate-950/80 px-5 py-2.5 rounded-2xl border border-slate-800/40">
              <div className="text-slate-400 text-[10px] uppercase tracking-widest font-semibold flex items-center gap-1">
                <TimerIcon className="h-3 w-3 text-pink-400" /> CHRONO
              </div>
              <div className="flex items-baseline font-mono text-3xl md:text-4xl font-extrabold tracking-tight mt-1">
                <span className="text-white">{minStr}</span>
                <span className="text-pink-500 px-0.5">:</span>
                <span className="text-white">{secStr}</span>
                <span className="text-pink-500 text-lg ml-0.5">.</span>
                <span className="text-slate-400 text-lg font-medium">{centiStr}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Primary Actions & History Panel */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Action Buttons */}
          <div className="flex items-center gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800/60 justify-center lg:justify-start">
            <button
              id="stopwatch_start_pause_btn"
              onClick={handleStartPause}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm tracking-wide shadow-lg transition-all transform active:scale-95 ${
                isRunning
                  ? "bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30"
                  : "bg-teal-500 hover:bg-teal-400 text-slate-950 hover:shadow-teal-500/20"
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="h-4.5 w-4.5" /> PAUSE
                </>
              ) : (
                <>
                  <Play className="h-4.5 w-4.5 fill-current" /> START
                </>
              )}
            </button>

            <button
              id="stopwatch_lap_btn"
              disabled={!isRunning}
              onClick={handleLap}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm tracking-wide border transition-all ${
                isRunning
                  ? "border-slate-700 bg-slate-800/40 hover:bg-slate-800 text-white cursor-pointer active:scale-95"
                  : "border-slate-800/40 text-slate-600 bg-transparent cursor-not-allowed"
              }`}
            >
              <Flag className="h-4.5 w-4.5" /> LAP
            </button>

            <button
              id="stopwatch_reset_btn"
              disabled={time === 0}
              onClick={handleReset}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm tracking-wide border transition-all ${
                time > 0
                  ? "border-rose-500/20 bg-rose-950/20 hover:bg-rose-950/40 text-rose-300 cursor-pointer active:scale-95"
                  : "border-slate-800/40 text-slate-600 bg-transparent cursor-not-allowed"
              }`}
            >
              <RotateCcw className="h-4.5 w-4.5" /> RESET
            </button>
          </div>

          {/* Laps List History */}
          <div className="bg-slate-900/60 border border-slate-800/60 rounded-2xl overflow-hidden shadow-inner">
            <div className="flex items-center justify-between px-5 py-3 bg-slate-950/40 border-b border-slate-800/60">
              <span className="text-xs font-bold text-slate-300 tracking-wide uppercase">Lap Times</span>
              <span className="text-xxs font-mono text-slate-500 uppercase">{laps.length} Total</span>
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-slate-800/40">
              {laps.length === 0 ? (
                <div className="flex items-center justify-center py-12 text-slate-500 text-xs">
                  Trigger laps during execution to save timestamp cuts
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {laps.map((lapTime, idx) => {
                    const currentLapNumber = laps.length - idx;
                    const { minStr: lMin, secStr: lSec, centiStr: lCenti } = formatTimeParts(lapTime);

                    // Calculate delta differences between laps
                    const lapDiff = idx < laps.length - 1 ? lapTime - laps[idx + 1] : lapTime;
                    const { minStr: dMin, secStr: dSec, centiStr: dCenti } = formatTimeParts(lapDiff);

                    return (
                      <motion.div
                        initial={{ opacity: 0, x: -15 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 15 }}
                        key={idx}
                        className="flex items-center justify-between px-5 py-3 text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-pink-400 bg-pink-500/10 px-2 py-0.5 rounded-md min-w-8 text-center text-[11px]">
                            #{currentLapNumber}
                          </span>
                          <span className="text-slate-400 text-xxs font-mono">
                            Delta: +{dMin}:{dSec}.{dCenti}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-200 tracking-wide text-sm">
                          {lMin}:{lSec}.{lCenti}
                        </span>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
