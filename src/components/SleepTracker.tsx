import React, { useState } from "react";
import { SleepLog } from "../types";
import { Moon, Sun, Award, Zap, Activity, Plus, Trash2, Sliders } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playBeepSound } from "../utils/audioEngine";

interface SleepTrackerProps {
  logs: SleepLog[];
  onAddLog: (log: SleepLog) => void;
  onDeleteLog: (id: string) => void;
  onAskAIForSleepAnalysis: () => void;
}

export default function SleepTracker({ logs, onAddLog, onDeleteLog, onAskAIForSleepAnalysis }: SleepTrackerProps) {
  const [bedtime, setBedtime] = useState("23:00");
  const [wakeTime, setWakeTime] = useState("07:00");
  const [quality, setQuality] = useState(4);
  const [notes, setNotes] = useState("");

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    playBeepSound();

    // Calculate sleep duration helper
    const [bedH, bedM] = bedtime.split(":").map(Number);
    const [wakeH, wakeM] = wakeTime.split(":").map(Number);

    let duration = 0;
    const bedMinutes = bedH * 60 + bedM;
    const wakeMinutes = wakeH * 60 + wakeM;

    if (wakeMinutes >= bedMinutes) {
      duration = (wakeMinutes - bedMinutes) / 60;
    } else {
      // Overnight sleep span
      duration = (1440 - bedMinutes + wakeMinutes) / 60;
    }

    const newLog: SleepLog = {
      id: Math.random().toString(36).substring(2, 9),
      date: new Date().toISOString().split("T")[0],
      bedtime,
      wakeTime,
      sleepDuration: parseFloat(duration.toFixed(1)),
      quality,
      notes: notes.trim(),
    };

    onAddLog(newLog);
    setNotes("");
  };

  // Compute stats helper
  const totalSleep = logs.reduce((sum, item) => sum + item.sleepDuration, 0);
  const avgDuration = logs.length > 0 ? (totalSleep / logs.length).toFixed(1) : "0";
  const avgQuality = logs.length > 0 ? (logs.reduce((sum, item) => sum + item.quality, 0) / logs.length).toFixed(1) : "0";

  return (
    <div id="sleep_tracker_container" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-wide text-white glow-teal">Sleep Routine Analyzer (ঘুমের প্যাটার্ন ট্র্যাকার)</h2>
          <p className="text-xs text-gray-400 font-light">
            Monitor nighttime routines, log durations, and allow Clock AI to calibrate the optimal, healthy wakeup alarm automatically.
          </p>
        </div>
      </div>

      {/* Grid panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left forms */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleSaveLog}
            className="glass-panel p-5 rounded-2xl border border-slate-800/80 space-y-4"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800/40 text-teal-400 font-bold text-sm">
              <Moon className="h-4.5 w-4.5 text-indigo-400" /> LOG NEW SLEEP SESSION
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Moon className="h-3.5 w-3.5 text-indigo-400" /> Bedtime
                </label>
                <input
                  id="sleep_bedtime_input"
                  type="time"
                  required
                  value={bedtime}
                  onChange={(e) => setBedtime(e.target.value)}
                  className="w-full text-center font-mono py-2 bg-slate-950/80 rounded-xl border border-slate-800 text-teal-400 focus:outline-none focus:border-indigo-500 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <Sun className="h-3.5 w-3.5 text-amber-400 animate-pulse" /> Wakeup time
                </label>
                <input
                  id="sleep_wake_time_input"
                  type="time"
                  required
                  value={wakeTime}
                  onChange={(e) => setWakeTime(e.target.value)}
                  className="w-full text-center font-mono py-2 bg-slate-950/80 rounded-xl border border-slate-800 text-teal-400 focus:outline-none focus:border-amber-400 transition-all"
                />
              </div>
            </div>

            {/* Quality Rating */}
            <div className="space-y-1.5">
              <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider">Sleep Quality (1 to 5)</label>
              <div className="flex items-center justify-between gap-1 bg-slate-950/40 p-2 rounded-xl border border-slate-800">
                {[1, 2, 3, 4, 5].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      playBeepSound();
                      setQuality(val);
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-black transition-all ${
                      quality === val
                        ? "bg-teal-500 text-slate-950 shadow-md transform scale-105"
                        : "text-slate-400 hover:text-white bg-slate-900/60"
                    }`}
                  >
                    {val} ★
                  </button>
                ))}
              </div>
            </div>

            {/* Comments notes */}
            <div className="space-y-1.5">
              <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider">Sleep notes</label>
              <input
                id="sleep_notes_input"
                type="text"
                placeholder="e.g., Felt deep sleep, drank tea, woke up twice..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2 text-xs text-white bg-slate-900/60 rounded-xl border border-slate-800 focus:outline-none focus:border-teal-500 transition-all"
              />
            </div>

            <button
              id="sleep_save_submit_btn"
              type="submit"
              className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-400 hover:to-indigo-500 text-slate-950 font-black text-xs tracking-wider rounded-xl uppercase transition-all duration-300 transform active:scale-95 flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4 text-slate-950 stroke-[3]" /> LOG SLEEP (যুক্ত করুন)
            </button>
          </form>

          {/* Average metrics layout */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-4 rounded-xl border border-slate-800/80 flex items-center gap-3">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <dt className="text-xxs text-slate-400 uppercase font-semibold">Avg. Duration</dt>
                <dd className="text-lg font-black text-white">{avgDuration} <span className="text-xs font-normal">Hrs</span></dd>
              </div>
            </div>

            <div className="glass-panel p-4 rounded-xl border border-slate-800/80 flex items-center gap-3">
              <div className="p-2 bg-pink-500/10 text-pink-400 rounded-lg">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <dt className="text-xxs text-slate-400 uppercase font-semibold">Avg. Quality</dt>
                <dd className="text-lg font-black text-teal-400">{avgQuality} <span className="text-xs font-normal">/ 5</span></dd>
              </div>
            </div>
          </div>
        </div>

        {/* Right side: Sleep list database & AI Assistant panel caller */}
        <div className="lg:col-span-7 space-y-4">
          {/* AI analyzer recommendation trigger box */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/60 via-slate-950 to-indigo-900/40 border border-indigo-500/20 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-2xl">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-2xl rounded-full pointer-events-none" />
            
            <div className="space-y-1 max-w-sm">
              <span className="flex items-center gap-1.5 text-xs text-indigo-300 font-extrabold uppercase tracking-widest">
                <Zap className="h-4 w-4 fill-current text-indigo-400 animate-pulse" /> CLOCK AI SLEEP ALIGNER
              </span>
              <p className="text-xs text-slate-300 leading-relaxed font-light">
                Analyze your sleep patterns with Clock AI to find optimal wake times based on sleep duration consistency.
              </p>
            </div>

            <button
              id="ai_sleep_analyze_btn"
              onClick={() => {
                playBeepSound();
                onAskAIForSleepAnalysis();
              }}
              className="py-2.5 px-4 bg-indigo-500 hover:bg-indigo-400 text-slate-950 font-black text-xs uppercase tracking-wide rounded-xl shadow-lg hover:shadow-indigo-500/20 transition-all shrink-0"
            >
              Analyze & Optimize (বিশ্লেষণ করুন)
            </button>
          </div>

          <div className="flex items-center justify-between pb-1 border-b border-slate-800/40">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">History Log</span>
            <span className="text-xxs font-mono text-slate-500">Record Book</span>
          </div>

          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
              <Moon className="h-10 w-10 text-slate-600 mb-3 animate-bounce" />
              <p className="text-slate-400 font-medium text-sm">No sleep logs registered yet</p>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">
                Log a few days of sleep routine to start getting precise recommendation cycles.
              </p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              <AnimatePresence initial={false}>
                {logs.map((log) => (
                  <motion.div
                    layout
                    key={log.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="glass-panel p-4 rounded-xl border border-slate-800 flex items-center justify-between gap-4 justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black text-teal-400 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-lg font-mono">
                          {log.date}
                        </span>
                        <span className="text-slate-300 font-mono text-xs flex items-center gap-1.5">
                          {log.bedtime} <Moon className="h-3 w-3 text-indigo-400" /> to {log.wakeTime} <Sun className="h-3 w-3 text-amber-400" />
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-2 text-xxs block">
                        <span className="font-bold text-slate-100 uppercase">Duration: {log.sleepDuration} hrs</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-yellow-400 font-extrabold">{log.quality} ★ Sleep Rating</span>
                        {log.notes && (
                          <>
                            <span className="text-slate-600">•</span>
                            <span className="text-slate-400 capitalize truncate max-w-xs block italic">"{log.notes}"</span>
                          </>
                        )}
                      </div>
                    </div>

                    <button
                      id={`delete_sleep_log_${log.id}`}
                      onClick={() => {
                        playBeepSound();
                        onDeleteLog(log.id);
                      }}
                      className="p-1 px-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      title="Remove Record"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
