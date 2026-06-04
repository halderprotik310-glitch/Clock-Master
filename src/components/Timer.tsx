import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, AlertTriangle, Bell } from "lucide-react";
import { motion } from "motion/react";
import { playBeepSound, playAlarmSound, stopAlarmSound } from "../utils/audioEngine";

export default function Timer() {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);

  const [totalSeconds, setTotalSeconds] = useState(300); // 5 min default
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [isRunning, setIsRunning] = useState(false);
  const [ringAlarm, setRingAlarm] = useState(false);

  const intervalRef = useRef<any>(null);

  // Sync internal state when slider controls are adjusted (if not running)
  useEffect(() => {
    if (!isRunning) {
      const total = hours * 3600 + minutes * 60 + seconds;
      setTotalSeconds(total);
      setSecondsLeft(total);
    }
  }, [hours, minutes, seconds, isRunning]);

  // Main ticker runner
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            setRingAlarm(true);
            playAlarmSound("default");
            if (intervalRef.current) clearInterval(intervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const handleStartPause = () => {
    if (secondsLeft <= 0) return;
    playBeepSound();
    setIsRunning(!isRunning);
  };

  const handleReset = () => {
    playBeepSound();
    setIsRunning(false);
    setRingAlarm(false);
    stopAlarmSound();
    const total = hours * 3600 + minutes * 60 + seconds;
    setSecondsLeft(total || 300); // fallback to 5m if 0
  };

  const handlePreset = (mins: number) => {
    playBeepSound();
    setIsRunning(false);
    setRingAlarm(false);
    stopAlarmSound();
    setHours(Math.floor(mins / 60));
    setMinutes(mins % 60);
    setSeconds(0);
    setTotalSeconds(mins * 60);
    setSecondsLeft(mins * 60);
  };

  const handleStopRingtone = () => {
    setRingAlarm(false);
    stopAlarmSound();
  };

  // Format visual times
  const formatTime = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;

    return {
      hStr: h.toString().padStart(2, "0"),
      mStr: m.toString().padStart(2, "0"),
      sStr: s.toString().padStart(2, "0"),
    };
  };

  const { hStr, mStr, sStr } = formatTime(secondsLeft);
  
  // Progress ratio for ring dial (0 to 1)
  const progressRatio = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const strokeDashoffset = 2 * Math.PI * 90 * (1 - progressRatio); // radius 90 px

  return (
    <div id="timer_container" className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-wide text-white glow-teal">Timer (টাইমার)</h2>
        <p className="text-xs text-gray-400">Precision sandglass countdown timer with alarms</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left column: SVG Progress ring Countdown */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-64 h-64 md:w-72 md:h-72 rounded-full flex items-center justify-center">
            {/* SVG circular track */}
            <svg className="w-full h-full transform -rotate-90 select-none">
              <circle
                cx="50%"
                cy="50%"
                r="90"
                className="stroke-slate-800/80 fill-none"
                strokeWidth="8"
              />
              <motion.circle
                cx="50%"
                cy="50%"
                r="90"
                className="stroke-cyber-teal fill-none filter drop-shadow-[0_0_8px_rgba(6,182,212,0.5)]"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 90}
                animate={{ strokeDashoffset }}
                transition={{ duration: isRunning ? 1 : 0.3, ease: "linear" }}
              />
            </svg>

            {/* Inner text values */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              {ringAlarm ? (
                <div className="animate-bounce mb-1">
                  <Bell className="h-10 w-10 text-rose-500 filter drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                </div>
              ) : (
                <span className="text-slate-400 text-[10px] uppercase tracking-widest font-semibold">
                  Countdown
                </span>
              )}

              {ringAlarm ? (
                <span className="text-rose-500 font-bold text-lg animate-pulse">TIME’S UP!</span>
              ) : (
                <div className="font-mono text-3xl md:text-4xl font-extrabold tracking-tight mt-1 text-white">
                  {hStr !== "00" && (
                    <>
                      <span>{hStr}</span>
                      <span className="text-teal-400 px-0.5">:</span>
                    </>
                  )}
                  <span>{mStr}</span>
                  <span className="text-teal-400 px-0.5">:</span>
                  <span>{sStr}</span>
                </div>
              )}
            </div>
          </div>

          {ringAlarm && (
            <motion.button
              id="stop_timer_alarm_btn"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={handleStopRingtone}
              className="mt-4 px-6 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-xs tracking-wider uppercase animate-pulse shadow-xl"
            >
              Stop Sound (বন্ধ করুন)
            </motion.button>
          )}
        </div>

        {/* Right column: Form Adjusters & Quick Actions */}
        <div className="lg:col-span-7 space-y-6">
          {/* Quick presets row */}
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Rapid Presets</span>
            <div className="flex flex-wrap gap-2 mt-2">
              {[1, 3, 5, 10, 15, 30].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handlePreset(mins)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-teal-500/40 hover:bg-teal-900/15 text-xs text-slate-300 font-medium transition-all"
                >
                  {mins} min
                </button>
              ))}
            </div>
          </div>

          {/* Slider input boxes (enabled when not running) */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/40">
              <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">Adjust Timer Configuration</span>
              {isRunning && <span className="text-[10px] text-teal-400 font-semibold uppercase animate-pulse">Running Locked</span>}
            </div>

            <div className="grid grid-cols-3 gap-4">
              {/* Hours */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-slate-400 text-xxs">
                  <span>HOURS</span>
                  <span className="font-mono">{hours}h</span>
                </div>
                <input
                  id="timer_hours_range"
                  type="range"
                  min="0"
                  max="12"
                  disabled={isRunning}
                  value={hours}
                  onChange={(e) => setHours(parseInt(e.target.value))}
                  className="w-full accent-cyber-teal h-1.5 rounded bg-slate-800/60 disabled:opacity-40"
                />
              </div>

              {/* Minutes */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-slate-400 text-xxs">
                  <span>MINUTES</span>
                  <span className="font-mono">{minutes}m</span>
                </div>
                <input
                  id="timer_minutes_range"
                  type="range"
                  min="0"
                  max="59"
                  disabled={isRunning}
                  value={minutes}
                  onChange={(e) => setMinutes(parseInt(e.target.value))}
                  className="w-full accent-cyber-teal h-1.5 rounded bg-slate-800/60 disabled:opacity-40"
                />
              </div>

              {/* Seconds */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-slate-400 text-xxs">
                  <span>SECONDS</span>
                  <span className="font-mono">{seconds}s</span>
                </div>
                <input
                  id="timer_seconds_range"
                  type="range"
                  min="0"
                  max="59"
                  disabled={isRunning}
                  value={seconds}
                  onChange={(e) => setSeconds(parseInt(e.target.value))}
                  className="w-full accent-cyber-teal h-1.5 rounded bg-slate-800/60 disabled:opacity-40"
                />
              </div>
            </div>
          </div>

          {/* Action triggers */}
          <div className="flex items-center gap-4 bg-slate-900/40 p-3 rounded-xl border border-slate-800/60 justify-center lg:justify-start">
            <button
              id="timer_start_pause_btn"
              disabled={secondsLeft <= 0}
              onClick={handleStartPause}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-xs tracking-wider transition-all transform active:scale-95 ${
                secondsLeft <= 0
                  ? "bg-slate-800 text-slate-600 border border-slate-700/20 cursor-not-allowed"
                  : isRunning
                  ? "bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-300 border border-yellow-500/30"
                  : "bg-cyber-teal hover:bg-teal-400 text-slate-950 font-extrabold shadow-lg hover:shadow-teal-500/10"
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" /> PAUSE
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" /> START COUNTDOWN
                </>
              )}
            </button>

            <button
              id="timer_reset_btn"
              onClick={handleReset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs tracking-wider border border-slate-800 bg-slate-800/30 hover:bg-slate-800 text-slate-300 transition-all active:scale-95"
            >
              <RotateCcw className="h-4 w-4" /> RESET
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
