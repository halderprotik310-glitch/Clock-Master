import React, { useState, useEffect } from "react";
import { WorldClockItem } from "../types";
import { Search, Globe, Plus, Trash2, ShieldAlert } from "lucide-react";
import { motion } from "motion/react";
import { playBeepSound } from "../utils/audioEngine";

// Static database of major worldwide cities with accurate IANA timezones
const PRESET_CITIES = [
  { city: "Dhaka", country: "Bangladesh", timezone: "Asia/Dhaka", offset: "GMT+6" },
  { city: "New York", country: "United States", timezone: "America/New_York", offset: "GMT-4" },
  { city: "London", country: "United Kingdom", timezone: "Europe/London", offset: "GMT+1" },
  { city: "Tokyo", country: "Japan", timezone: "Asia/Tokyo", offset: "GMT+9" },
  { city: "Sydney", country: "Australia", timezone: "Australia/Sydney", offset: "GMT+10" },
  { city: "Mumbai", country: "India", timezone: "Asia/Kolkata", offset: "GMT+5.5" },
  { city: "Dubai", country: "United Arab Emirates", timezone: "Asia/Dubai", offset: "GMT+4" },
  { city: "Paris", country: "France", timezone: "Europe/Paris", offset: "GMT+2" },
  { city: "Cairo", country: "Egypt", timezone: "Africa/Cairo", offset: "GMT+2" },
  { city: "Moscow", country: "Russia", timezone: "Europe/Moscow", offset: "GMT+3" },
  { city: "Singapore", country: "Singapore", timezone: "Asia/Singapore", offset: "GMT+8" },
  { city: "Rio de Janeiro", country: "Brazil", timezone: "America/Sao_Paulo", offset: "GMT-3" },
  { city: "Cape Town", country: "South Africa", timezone: "Africa/Johannesburg", offset: "GMT+2" },
  { city: "Riyadh", country: "Saudi Arabia", timezone: "Asia/Riyadh", offset: "GMT+3" },
  { city: "Toronto", country: "Canada", timezone: "America/Toronto", offset: "GMT-4" },
  { city: "Seoul", country: "South Korea", timezone: "Asia/Seoul", offset: "GMT+9" },
  { city: "Istanbul", country: "Turkey", timezone: "Europe/Istanbul", offset: "GMT+3" },
  { city: "Bangkok", country: "Thailand", timezone: "Asia/Bangkok", offset: "GMT+7" },
  { city: "Nairobi", country: "Kenya", timezone: "Africa/Nairobi", offset: "GMT+3" },
  { city: "Mexico City", country: "Mexico", timezone: "America/Mexico_City", offset: "GMT-6" },
];

interface WorldClockProps {
  clocks: WorldClockItem[];
  onAddClock: (clock: WorldClockItem) => void;
  onDeleteClock: (id: string) => void;
}

export default function WorldClock({ clocks, onAddClock, onDeleteClock }: WorldClockProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<typeof PRESET_CITIES>([]);
  const [currentTimes, setCurrentTimes] = useState<{ [id: string]: string }>({});
  const [currentDates, setCurrentDates] = useState<{ [id: string]: string }>({});
  const [analogHands, setAnalogHands] = useState<{ [id: string]: { h: number; m: number; s: number } }>({});

  // Core ticker updating all card times of active world clocks
  useEffect(() => {
    const updateTimes = () => {
      const times: { [id: string]: string } = {};
      const dates: { [id: string]: string } = {};
      const hands: { [id: string]: { h: number; m: number; s: number } } = {};

      clocks.forEach((clk) => {
        try {
          const now = new Date();
          // Format based on timezone
          const formatterTime = new Intl.DateTimeFormat("en-US", {
            timeZone: clk.timezone,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
          });
          const formatterDate = new Intl.DateTimeFormat("en-US", {
            timeZone: clk.timezone,
            weekday: "short",
            month: "short",
            day: "numeric",
          });

          // Extract hours/minutes/seconds for analog clock calculation
          const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: clk.timezone,
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
            hour12: false,
          }).formatToParts(now);

          const h = parseInt(parts.find((p) => p.type === "hour")?.value || "0");
          const m = parseInt(parts.find((p) => p.type === "minute")?.value || "0");
          const s = parseInt(parts.find((p) => p.type === "second")?.value || "x");

          times[clk.id] = formatterTime.format(now);
          dates[clk.id] = formatterDate.format(now);
          hands[clk.id] = { h, m, s };
        } catch (e) {
          times[clk.id] = "Error Time";
          dates[clk.id] = "Error Date";
          hands[clk.id] = { h: 0, m: 0, s: 0 };
        }
      });

      setCurrentTimes(times);
      setCurrentDates(dates);
      setAnalogHands(hands);
    };

    updateTimes();
    const interval = setInterval(updateTimes, 1000);
    return () => clearInterval(interval);
  }, [clocks]);

  // Handle Search input
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const q = searchQuery.toLowerCase();
    const filtered = PRESET_CITIES.filter(
      (c) => c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    );
    setSearchResults(filtered);
  }, [searchQuery]);

  const handleAddNewClock = (preset: typeof PRESET_CITIES[0]) => {
    playBeepSound();
    // Check if timezone already exists
    if (clocks.some((c) => c.timezone === preset.timezone)) {
      return;
    }
    const newItem: WorldClockItem = {
      id: Math.random().toString(36).substring(2, 9),
      city: preset.city,
      country: preset.country,
      timezone: preset.timezone,
      offset: preset.offset,
    };
    onAddClock(newItem);
    setSearchQuery("");
  };

  return (
    <div id="world_clock_container" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-wide text-white glow-violet">World Clock (বিশ্ব ঘড়ি)</h2>
          <p className="text-xs text-gray-400">Track current time in multiple places across the globe</p>
        </div>

        {/* Global Search Bar */}
        <div className="relative w-full md:w-80">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-violet-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            id="world_clock_search_input"
            type="text"
            className="w-full pl-9 pr-4 py-2 text-sm text-gray-200 border border-slate-700/60 rounded-xl bg-slate-900/60 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition-all font-sans"
            placeholder="Search city or country..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          {/* Search Dropdown Panel */}
          {searchResults.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute z-30 w-full mt-2 glass-panel border border-violet-500/20 rounded-xl max-h-64 overflow-y-auto shadow-2xl p-2 space-y-1"
            >
              {searchResults.map((item) => {
                const isAlreadyAdded = clocks.some((c) => c.timezone === item.timezone);
                return (
                  <button
                    key={item.timezone}
                    onClick={() => !isAlreadyAdded && handleAddNewClock(item)}
                    disabled={isAlreadyAdded}
                    className={`flex items-center justify-between w-full p-2.5 rounded-lg text-left text-xs transition-all ${
                      isAlreadyAdded
                        ? "text-slate-500 cursor-not-allowed bg-transparent"
                        : "text-slate-300 hover:bg-violet-900/40 hover:text-white"
                    }`}
                  >
                    <div>
                      <div className="font-semibold text-sm">{item.city}</div>
                      <div className="text-gray-400 text-xxs font-light">
                        {item.country} • {item.timezone}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono bg-slate-800 text-violet-400 px-1.5 py-0.5 rounded text-xxs">
                        {item.offset}
                      </span>
                      {isAlreadyAdded ? (
                        <span className="text-[10px] text-teal-400 font-medium">Added</span>
                      ) : (
                        <div className="p-1 rounded-full bg-violet-600/20 text-violet-300">
                          <Plus className="h-3 w-3" />
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </motion.div>
          )}
        </div>
      </div>

      {clocks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-950/20">
          <Globe className="h-12 w-12 text-slate-600 animate-pulse mb-3" />
          <p className="text-slate-400 font-medium text-sm">No world clocks added yet</p>
          <p className="text-slate-500 text-xs mt-1 max-w-xs">
            Type in the search box to add different countries and track their local time side by side!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clocks.map((clk) => {
            const timeStr = currentTimes[clk.id] || "--:--:--";
            const dateStr = currentDates[clk.id] || "Calculating...";
            const hands = analogHands[clk.id] || { h: 0, m: 0, s: 0 };

            // Degrees for analog style
            const sDeg = hands.s * 6;
            const mDeg = hands.m * 6 + hands.s * 0.1;
            const hDeg = (hands.h % 12) * 30 + hands.m * 0.5;

            return (
              <motion.div
                layout
                key={clk.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="relative overflow-hidden glass-panel rounded-2xl p-5 flex items-center justify-between gap-4 border border-slate-800 hover:border-violet-500/30 transition-all shadow-xl group"
              >
                {/* Visual grid light accents */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 blur-2xl rounded-full" />

                {/* Left Side: Clock details */}
                <div className="space-y-2 flex-grow">
                  <div>
                    <h3 className="text-lg font-bold text-white group-hover:text-violet-400 transition-colors leading-snug">
                      {clk.city}
                    </h3>
                    <p className="text-xxs text-slate-400 uppercase tracking-widest">{clk.country}</p>
                  </div>

                  <div className="font-mono text-xl font-bold tracking-tight text-teal-400 glow-teal select-none">
                    {timeStr}
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-slate-400 text-xs font-light">{dateStr}</span>
                    <span className="text-[10px] font-semibold bg-violet-950/60 border border-violet-800/40 text-violet-300 px-1.5 py-0.5 rounded-full select-none">
                      {clk.offset}
                    </span>
                  </div>
                </div>

                {/* Right Side: Analog Face, Delete button */}
                <div className="flex flex-col items-center justify-between gap-4">
                  {/* Miniature Analog Clock face */}
                  <div className="relative w-16 h-16 rounded-full border border-slate-700/50 bg-slate-950/60 flex items-center justify-center flex-shrink-0 select-none shadow-inner">
                    {/* Clock Hands */}
                    <div
                      className="absolute w-0.5 h-4 bg-gray-400 rounded-full origin-bottom bottom-1/2 left-1/2 -translate-x-1/2 transition-transform"
                      style={{ transform: `rotate(${hDeg}deg)` }}
                    />
                    <div
                      className="absolute w-0.5 h-6 bg-slate-300 rounded-full origin-bottom bottom-1/2 left-1/2 -translate-x-1/2 transition-transform"
                      style={{ transform: `rotate(${mDeg}deg)` }}
                    />
                    <div
                      className="absolute w-px h-7 bg-pink-500 origin-bottom bottom-1/2 left-1/2 -translate-x-1/2 transition-transform"
                      style={{ transform: `rotate(${sDeg}deg)` }}
                    />
                    {/* Clock center pin */}
                    <div className="w-1.5 h-1.5 rounded-full bg-teal-400 z-10" />
                  </div>

                  {/* Delete Button on Hover */}
                  <button
                    id={`delete_clock_${clk.id}`}
                    onClick={() => {
                      playBeepSound();
                      onDeleteClock(clk.id);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="Remove Clock"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
