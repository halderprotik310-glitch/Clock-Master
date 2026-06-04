import React, { useState, useEffect } from "react";
import { SystemAlarm, WorldClockItem, SleepLog, ChatMessage } from "./types";
import WorldClock from "./components/WorldClock";
import Stopwatch from "./components/Stopwatch";
import Timer from "./components/Timer";
import AlarmManager from "./components/AlarmManager";
import SleepTracker from "./components/SleepTracker";
import ClockAI from "./components/ClockAI";

import {
  Clock,
  AlarmClock as AlarmIcon,
  Timer as TimerIcon,
  Moon,
  Sparkles,
  Wifi,
  Github,
  Globe,
  BellRing,
  Volume2,
  X,
  Search,
  CheckCircle2,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playBeepSound, playAlarmSound, stopAlarmSound } from "./utils/audioEngine";

// Fallback World clocks presets loaded on very launch
const INITIAL_WORLD_CLOCKS: WorldClockItem[] = [
  { id: "wc-1", city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka", offset: "GMT+6" },
  { id: "wc-2", city: "London", country: "United Kingdom", timezone: "Europe/London", offset: "GMT+1" },
  { id: "wc-3", city: "New York", country: "United States", timezone: "America/New_York", offset: "GMT-4" },
];

export default function App() {
  // Tabs switcher: "home" | "alarms" | "stopwatch" | "timer" | "sleep"
  const [activeTab, setActiveTab] = useState<string>("home");

  // Persistent States loaded from localStorage
  const [alarms, setAlarms] = useState<SystemAlarm[]>(() => {
    const saved = localStorage.getItem("clock_master_alarms");
    return saved ? JSON.parse(saved) : [];
  });

  const [worldClocks, setWorldClocks] = useState<WorldClockItem[]>(() => {
    const saved = localStorage.getItem("clock_master_world_clocks");
    return saved ? JSON.parse(saved) : INITIAL_WORLD_CLOCKS;
  });

  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>(() => {
    const saved = localStorage.getItem("clock_master_sleep_logs");
    return saved ? JSON.parse(saved) : [];
  });

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("clock_master_chat_history");
    return saved ? JSON.parse(saved) : [];
  });

  // Current local live ticker state
  const [localTime, setLocalTime] = useState<string>("");
  const [localSeconds, setLocalSeconds] = useState<string>("");
  const [localPeriod, setLocalPeriod] = useState<string>("");
  const [localDate, setLocalDate] = useState<string>("");

  // Search country timezone from home screen
  const [homeCountrySearch, setHomeCountrySearch] = useState("");
  const [countrySearchMatches, setCountrySearchMatches] = useState<any[]>([]);

  // States for active sounding alarm triggering
  const [ringingAlarm, setRingingAlarm] = useState<SystemAlarm | null>(null);
  const [isSnoozed, setIsSnoozed] = useState(false);

  // Sync state modifications to LocalStorage seamlessly
  useEffect(() => {
    localStorage.setItem("clock_master_alarms", JSON.stringify(alarms));
  }, [alarms]);

  useEffect(() => {
    localStorage.setItem("clock_master_world_clocks", JSON.stringify(worldClocks));
  }, [worldClocks]);

  useEffect(() => {
    localStorage.setItem("clock_master_sleep_logs", JSON.stringify(sleepLogs));
  }, [sleepLogs]);

  useEffect(() => {
    localStorage.setItem("clock_master_chat_history", JSON.stringify(chatHistory));
  }, [chatHistory]);

  // Main high-precision ticking loops
  useEffect(() => {
    const updateLocalTime = () => {
      const now = new Date();
      
      // Formatting time parts
      const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
      const secStr = now.getSeconds().toString().padStart(2, "0");
      const periodStr = timeStr.slice(-2); // AM/PM
      const formattedTime = timeStr.slice(0, -3); // Hour:Min

      const dateStr = now.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });

      setLocalTime(formattedTime);
      setLocalSeconds(secStr);
      setLocalPeriod(periodStr);
      setLocalDate(dateStr);

      // Check alarms triggering every second
      const currentHHMM = now.toTimeString().slice(0, 5); // "HH:MM" e.g., "14:30"
      
      // Check day names matching (e.g. "Mon")
      const currentDayName = now.toLocaleDateString("en-US", { weekday: "short" }); // "Mon", "Tue"

      alarms.forEach((al) => {
        if (al.active && al.time === currentHHMM && now.getSeconds() === 0) {
          // If a schedule exists, only ring if today aligns
          if (al.repeat.length > 0 && !al.repeat.includes(currentDayName)) {
            return; // skip today
          }
          // Ring Alarm!
          setRingingAlarm(al);
          playAlarmSound(al.sound, al.customAudioData);
        }
      });
    };

    updateLocalTime();
    const interval = setInterval(updateLocalTime, 1000);
    return () => clearInterval(interval);
  }, [alarms]);

  // Dismis Alarm
  const handleDismissAlarm = () => {
    stopAlarmSound();
    setRingingAlarm(null);
    setIsSnoozed(false);
  };

  // Snooze Alarm by 5 minutes helper
  const handleSnoozeAlarm = () => {
    if (!ringingAlarm) return;
    playBeepSound();
    stopAlarmSound();

    // Calculate snoozed target HH:MM time (5 minutes ahead)
    const now = new Date();
    now.setMinutes(now.getMinutes() + 5);
    const snoozeHHMM = now.toTimeString().slice(0, 5);

    // Save dynamic snoozed temp alarm
    const snoozedTriggerObj: SystemAlarm = {
      id: Math.random().toString(36).substring(2, 9),
      time: snoozeHHMM,
      label: `Snooze Loop: ${ringingAlarm.label}`,
      active: true,
      repeat: [],
      sound: ringingAlarm.sound,
      soundName: ringingAlarm.soundName,
      customAudioData: ringingAlarm.customAudioData,
    };

    setAlarms((prev) => [snoozedTriggerObj, ...prev]);
    setRingingAlarm(null);
    alert(`Snoozed! New wakeup trigger registered at ${snoozeHHMM}`);
  };

  // Chat message helper routing to Node AI backend
  const handleSendMessageToAI = async (messageText: string) => {
    // Add user question to history
    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2, 9),
      role: "user",
      text: messageText,
      timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
    };

    const nextChatHistory = [...chatHistory, userMsg];
    setChatHistory(nextChatHistory);

    try {
      // Package current app state context to keep model contextualised
      const systemContext = `
Active Alarms count: ${alarms.length}. 
Alarms setup: ${JSON.stringify(alarms.map((a) => ({ id: a.id, time: a.time, label: a.label, active: a.active, sound: a.soundName })))}.
Active world clocks count: ${worldClocks.length}. Clocks timezone tracking list: ${worldClocks.map((w) => w.city).join(", ")}.
Sleep records logs count: ${sleepLogs.length}. Sleep logs list details: ${JSON.stringify(sleepLogs)}.
Current local timezone system time: ${localTime} ${localPeriod} (${localDate}).
By Designer signature code: BY PROTIK PRO.
`;

      const response = await fetch("/api/clock-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: messageText,
          chatHistory: nextChatHistory.slice(-8), // send last few turns,
          systemContext
        }),
      });

      if (!response.ok) {
        throw new Error("Local backend node api breakdown");
      }

      const data = await response.json();

      // Implement Actions if requested by Clock AI
      let processedActions: { type: string; details?: string }[] = [];
      if (data.actions && data.actions.length > 0) {
        data.actions.forEach((act: any) => {
          handleAIEngineActions(act);
          processedActions.push({
            type: act.type,
            details: act.time || act.city || (act.durationSec && `${act.durationSec}s`) || "",
          });
        });
      }

      // Add model response to chat
      const modelMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: data.reply || "Greetings, I processed your query.",
        timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        executedActions: processedActions,
      };

      setChatHistory((prev) => [...prev, modelMsg]);
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        role: "model",
        text: "Sorry, I am facing internet connection latency or GEMINI_API_KEY is missing in your workspace. Please configure it in Settings > Secrets to utilize the Clock AI features!",
        timestamp: new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
      };
      setChatHistory((prev) => [...prev, errorMsg]);
    }
  };

  // Clock AI action dispatcher
  const handleAIEngineActions = (actionObj: { type: string; [key: string]: any }) => {
    try {
      switch (actionObj.type) {
        case "SET_ALARM":
          if (actionObj.time) {
            const tempAlarm: SystemAlarm = {
              id: Math.random().toString(36).substring(2, 9),
              time: actionObj.time,
              label: actionObj.label || "AI Calibrated Routine",
              active: true,
              repeat: [],
              sound: "default",
              soundName: "Premium Wake Bell",
            };
            setAlarms((prev) => [tempAlarm, ...prev]);
            setActiveTab("alarms");
          }
          break;
        case "ADD_WORLD_CLOCK":
          if (actionObj.city) {
            // Check world presets matching
            const foundPreset = [
              { city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka", offset: "GMT+6" },
              { city: "New York", country: "United States", timezone: "America/New_York", offset: "GMT-4" },
              { city: "London", country: "United Kingdom", timezone: "Europe/London", offset: "GMT+1" },
              { city: "Tokyo", country: "Japan", timezone: "Asia/Tokyo", offset: "GMT+9" },
              { city: "Sydney", country: "Australia", timezone: "Australia/Sydney", offset: "GMT+10" },
              { city: "Mumbai", country: "India", timezone: "Asia/Kolkata", offset: "GMT+5.5" },
              { city: "Paris", country: "France", timezone: "Europe/Paris", offset: "GMT+2" },
            ].find((c) => c.city.toLowerCase() === actionObj.city.toLowerCase());

            if (foundPreset && !worldClocks.some((c) => c.timezone === foundPreset.timezone)) {
              setWorldClocks((prev) => [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  ...foundPreset,
                },
                ...prev,
              ]);
            } else {
              // Custom dynamic item
              const targetCity = actionObj.city;
              const newItem: WorldClockItem = {
                id: Math.random().toString(36).substring(2, 9),
                city: targetCity[0].toUpperCase() + targetCity.slice(1),
                country: "World Zone",
                timezone: `Asia/${targetCity}`, // guess offset lookup
                offset: "GMT+X",
              };
              setWorldClocks((prev) => [newItem, ...prev]);
            }
            setActiveTab("home");
          }
          break;
        case "START_STOPWATCH":
          setActiveTab("stopwatch");
          // Dispatch DOM simulated event or alert
          break;
        case "STOP_STOPWATCH":
          setActiveTab("stopwatch");
          break;
        case "SET_TIMER":
          if (actionObj.durationSec) {
            setActiveTab("timer");
          }
          break;
        default:
          console.warn("Unhandled automatic action command", actionObj);
      }
    } catch (err) {
      console.error("Action handler exception", err);
    }
  };

  // Helper triggering AI sleep pattern analytics directly from sleep panel
  const handleAskAIForSleepAnalysis = () => {
    setActiveTab("ai");
    handleSendMessageToAI(
      "Analyze my logged sleep patterns of active history entries. Look for average quality metrics and suggest or automatically set an optimal wake-up alarm time for me."
    );
  };

  // Rapid screen navigation preset country search selector
  const handleQuickCountrySearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!homeCountrySearch.trim()) return;

    // Filter major global cities
    const PRESETS = [
      { city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka", offset: "GMT+6" },
      { city: "Tokyo", country: "Japan", timezone: "Asia/Tokyo", offset: "GMT+9" },
      { city: "London", country: "United Kingdom", timezone: "Europe/London", offset: "GMT+1" },
      { city: "New York", country: "United States", timezone: "America/New_York", offset: "GMT-4" },
      { city: "Mumbai", country: "India", timezone: "Asia/Kolkata", offset: "GMT+5.5" },
      { city: "Cairo", country: "Egypt", timezone: "Africa/Cairo", offset: "GMT+2" },
      { city: "Sydney", country: "Australia", timezone: "Australia/Sydney", offset: "GMT+10" },
    ];

    const matchVal = PRESETS.find(
      (p) =>
        p.country.toLowerCase().includes(homeCountrySearch.toLowerCase()) ||
        p.city.toLowerCase().includes(homeCountrySearch.toLowerCase())
    );

    if (matchVal) {
      if (!worldClocks.some((c) => c.timezone === matchVal.timezone)) {
        setWorldClocks((prev) => [
          {
            id: Math.random().toString(36).substring(2, 9),
            ...matchVal,
          },
          ...prev,
        ]);
        alert(`Successfully found and added local clock for ${matchVal.city}, (${matchVal.country})!`);
      } else {
        alert(`${matchVal.city} is already tracked on your world clock board.`);
      }
    } else {
      alert("Timezone for query not found in basic presets. Use Search City bar in World Clock tab for all major global hubs!");
    }
    setHomeCountrySearch("");
  };

  return (
    <div className="relative min-h-screen bg-slate-950 font-sans text-gray-200 overflow-x-hidden selection:bg-violet-600 selection:text-white flex flex-col justify-between">
      {/* Visual Ambient Plasma Background Circles */}
      <div className="absolute top-12 left-12 w-64 h-64 bg-violet-600/10 blur-[130px] rounded-full pointer-events-none" />
      <div className="absolute top-2/3 right-12 w-80 h-80 bg-teal-500/5 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-10 left-1/3 w-72 h-72 bg-pink-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Main navigation header */}
      <header className="sticky top-0 z-20 glass-panel border-b border-slate-900/60 p-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo center */}
          <div className="flex items-center gap-3 select-none">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20 glow-ring">
              <Clock className="h-5.5 w-5.5 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-black text-white tracking-widest uppercase">
                Clock master
              </h1>
              <span className="text-[10px] text-slate-400 font-mono tracking-wider font-light uppercase">
                Premium multi-engine chronometer panel
              </span>
            </div>
          </div>

          {/* Connected features notification badges */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 bg-teal-950/40 text-teal-400 border border-teal-800/20 rounded-full text-xxs font-bold uppercase tracking-wider">
              <Wifi className="h-3 w-3 animate-pulse" /> CLOCK AI: ONLINE
            </div>
            <div className="text-xxs text-slate-500 font-semibold bg-slate-900/60 p-1 px-2.5 rounded-full uppercase">
              Build Version: PRO V1
            </div>
          </div>
        </div>
      </header>

      {/* Primary Grid Layout */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 py-6 md:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Current local Clock panel & Quick actions */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Big live clock card */}
          <div className="glass-panel p-6 rounded-2xl border border-slate-800/80 shadow-2xl relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 w-28 h-28 bg-gradient-to-br from-violet-600/10 to-transparent blur-xl rounded-full" />
            
            <div className="space-y-4 text-center">
              <span className="inline-block px-3 py-1 bg-violet-500/10 text-violet-400 rounded-full text-[10px] uppercase font-bold tracking-widest">
                Local Time System
              </span>

              {/* Glowing Digit look */}
              <div className="flex items-baseline justify-center font-mono tracking-tight text-white font-extrabold text-5xl md:text-6xl text-center">
                <span>{localTime || "00:00"}</span>
                <span className="text-violet-500 animate-pulse px-1">:</span>
                <span className="text-slate-400 text-3xl font-semibold">{localSeconds || "00"}</span>
                <span className="text-xxs text-teal-400 font-bold ml-2 uppercase select-none">{localPeriod || "AM"}</span>
              </div>

              {/* Date */}
              <p className="text-slate-300 text-sm font-medium tracking-wide">
                {localDate || "Updating Date..."}
              </p>

              {/* Quick direct search lookup */}
              <form onSubmit={handleQuickCountrySearch} className="relative mt-2">
                <input
                  id="home_country_timezone_search"
                  type="text"
                  placeholder="Enter country to search local time..."
                  value={homeCountrySearch}
                  onChange={(e) => setHomeCountrySearch(e.target.value)}
                  className="w-full pl-3 pr-8 py-2 text-xxs bg-slate-950/60 border border-slate-800/80 rounded-xl focus:outline-none focus:border-violet-500 transition-all font-sans text-gray-200"
                />
                <button type="submit" className="absolute right-2.5 top-2.5 text-slate-500 hover:text-white">
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>

          {/* Clock AI Sidebar Integrations */}
          <ClockAI
            chatHistory={chatHistory}
            alarms={alarms}
            worldClocks={worldClocks}
            sleepLogs={sleepLogs}
            onSendMessage={handleSendMessageToAI}
            onTriggerAction={handleAIEngineActions}
            onClearHistory={() => setChatHistory([])}
          />
        </div>

        {/* Right column: Primary Tabs & Views */}
        <div className="lg:col-span-8 space-y-6">
          {/* Navigation tab triggers */}
          <div className="flex flex-wrap items-center gap-1 bg-slate-950 p-1.5 rounded-2xl border border-slate-900 shadow-inner">
            <button
              id="tab_trigger_home"
              onClick={() => { playBeepSound(); setActiveTab("home"); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-bold tracking-wide uppercase transition-all whitespace-nowrap ${
                activeTab === "home"
                  ? "bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/30 text-white shadow-md glow-violet"
                  : "text-slate-400 hover:text-white bg-transparent border border-transparent"
              }`}
            >
              <Globe className="h-4 w-4" /> World Clock
            </button>

            <button
              id="tab_trigger_alarms"
              onClick={() => { playBeepSound(); setActiveTab("alarms"); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-bold tracking-wide uppercase transition-all whitespace-nowrap ${
                activeTab === "alarms"
                  ? "bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/30 text-white shadow-md glow-violet"
                  : "text-slate-400 hover:text-white bg-transparent border border-transparent"
              }`}
            >
              <AlarmIcon className="h-4 w-4" /> Alarms
            </button>

            <button
              id="tab_trigger_stopwatch"
              onClick={() => { playBeepSound(); setActiveTab("stopwatch"); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-bold tracking-wide uppercase transition-all whitespace-nowrap ${
                activeTab === "stopwatch"
                  ? "bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/30 text-white shadow-md glow-violet"
                  : "text-slate-400 hover:text-white bg-transparent border border-transparent"
              }`}
            >
              <Clock className="h-4 w-4" /> Stopwatch
            </button>

            <button
              id="tab_trigger_timer"
              onClick={() => { playBeepSound(); setActiveTab("timer"); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-bold tracking-wide uppercase transition-all whitespace-nowrap ${
                activeTab === "timer"
                  ? "bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/30 text-white shadow-md glow-violet"
                  : "text-slate-400 hover:text-white bg-transparent border border-transparent"
              }`}
            >
              <TimerIcon className="h-4 w-4" /> Timer
            </button>

            <button
              id="tab_trigger_sleep"
              onClick={() => { playBeepSound(); setActiveTab("sleep"); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xxs font-bold tracking-wide uppercase transition-all whitespace-nowrap ${
                activeTab === "sleep"
                  ? "bg-gradient-to-r from-violet-600/10 to-indigo-600/10 border border-violet-500/30 text-white shadow-md glow-violet"
                  : "text-slate-400 hover:text-white bg-transparent border border-transparent"
              }`}
            >
              <Moon className="h-4 w-4" /> Sleep Patterns
            </button>
          </div>

          {/* Active view component renders */}
          <div className="p-6 rounded-2xl glass-panel border border-slate-900 shadow-2xl relative">
            <AnimatePresence mode="wait">
              {activeTab === "home" && (
                <motion.div
                  key="home_tab"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                >
                  <WorldClock
                    clocks={worldClocks}
                    onAddClock={(clk) => setWorldClocks((prev) => [clk, ...prev])}
                    onDeleteClock={(id) => setWorldClocks((prev) => prev.filter((c) => c.id !== id))}
                  />
                </motion.div>
              )}

              {activeTab === "alarms" && (
                <motion.div
                  key="alarms_tab"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                >
                  <AlarmManager
                    alarms={alarms}
                    onAddAlarm={(al) => setAlarms((prev) => [al, ...prev])}
                    onToggleAlarm={(id) =>
                      setAlarms((prev) =>
                        prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
                      )
                    }
                    onDeleteAlarm={(id) => setAlarms((prev) => prev.filter((a) => a.id !== id))}
                  />
                </motion.div>
              )}

              {activeTab === "stopwatch" && (
                <motion.div
                  key="stopwatch_tab"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                >
                  <Stopwatch />
                </motion.div>
              )}

              {activeTab === "timer" && (
                <motion.div
                  key="timer_tab"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                >
                  <Timer />
                </motion.div>
              )}

              {activeTab === "sleep" && (
                <motion.div
                  key="sleep_tab"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.15 }}
                >
                  <SleepTracker
                    logs={sleepLogs}
                    onAddLog={(log) => setSleepLogs((prev) => [log, ...prev])}
                    onDeleteLog={(id) => setSleepLogs((prev) => prev.filter((l) => l.id !== id))}
                    onAskAIForSleepAnalysis={handleAskAIForSleepAnalysis}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Immersive sound-firing modal triggers fullscreen */}
      <AnimatePresence>
        {ringingAlarm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 text-center select-none"
          >
            {/* Pulsing alarm bell decoration */}
            <motion.div
              animate={{
                scale: [1, 1.15, 1],
                rotate: [0, -10, 10, -10, 10, 0],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                repeatType: "mirror",
              }}
              className="p-6 rounded-full bg-rose-500/20 text-rose-500 filter drop-shadow-[0_0_20px_rgba(244,63,94,0.6)] mb-6"
            >
              <BellRing className="h-16 w-16" />
            </motion.div>

            <div className="space-y-2 mb-8 max-w-md">
              <span className="text-rose-400 font-mono text-sm tracking-widest font-black uppercase block">
                ALARM TRIGGERS!
              </span>
              <h2 className="text-5xl font-black text-white tracking-widest">
                {ringingAlarm.time}
              </h2>
              <p className="text-xl font-bold text-slate-200">
                {ringingAlarm.label}
              </p>
              <p className="text-xs text-slate-500 font-light italic flex items-center justify-center gap-1 pt-1">
                <Volume2 className="h-4.5 w-4.5 text-teal-400" /> Playing Track: {ringingAlarm.soundName}
              </p>
            </div>

            {/* Response buttons */}
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full max-w-sm">
              <button
                id="alarm_ringing_dismiss_btn"
                onClick={handleDismissAlarm}
                className="w-full py-4 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm uppercase tracking-wider transition-all shadow-xl active:scale-95"
              >
                Dismiss Alarm (বন্ধ করুন)
              </button>

              <button
                id="alarm_ringing_snooze_btn"
                onClick={handleSnoozeAlarm}
                className="w-full py-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-sm uppercase tracking-wider border border-slate-800 transition-all active:scale-95"
              >
                Snooze 5 Min (স্নুজ করুন)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer copyright BY PROTIK PRO */}
      <footer className="w-full py-6 text-center border-t border-slate-900/60 mt-12 bg-slate-950/80">
        <p className="text-xs text-slate-500 tracking-widest">
          CLOCK MASTER • PREMIUM ARCHITECTURE
        </p>
        <p className="text-sm font-black text-white tracking-wider uppercase mt-1">
          BY <span className="text-violet-500 glow-violet">PROTIK PRO</span>
        </p>
      </footer>
    </div>
  );
}
