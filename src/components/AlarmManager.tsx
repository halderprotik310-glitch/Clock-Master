import React, { useState, useRef } from "react";
import { SystemAlarm } from "../types";
import { Clock, Plus, Trash2, Volume2, Save, FileAudio, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playBeepSound } from "../utils/audioEngine";

interface AlarmManagerProps {
  alarms: SystemAlarm[];
  onAddAlarm: (alarm: SystemAlarm) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PRESET_SOUNDS = [
  { id: "default", name: "Premium Wake Bell" },
  { id: "cyber", name: "Beaming Cyber Wave" },
  { id: "relax", name: "Organic Morning Chime" },
  { id: "reggae", name: "Steel Drum Reggae Groove" },
];

export default function AlarmManager({ alarms, onAddAlarm, onToggleAlarm, onDeleteAlarm }: AlarmManagerProps) {
  const [newTime, setNewTime] = useState("07:00");
  const [newLabel, setNewLabel] = useState("");
  const [selectedRepeat, setSelectedRepeat] = useState<string[]>([]);
  const [soundType, setSoundType] = useState<string>("default");

  // Custom Audio selection state
  const [customAudioName, setCustomAudioName] = useState<string>("");
  const [customAudioData, setCustomAudioData] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDayToggle = (day: string) => {
    playBeepSound();
    if (selectedRepeat.includes(day)) {
      setSelectedRepeat(selectedRepeat.filter((d) => d !== day));
    } else {
      setSelectedRepeat([...selectedRepeat, day]);
    }
  };

  // Process custom audio upload with local FileReader converting to Data URL
  const handleCustomAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
      alert("audio file is too large (limit is 8MB for LocalStorage persistence)");
      return;
    }

    setCustomAudioName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setCustomAudioData(dataUrl);
      setSoundType("custom");
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    playBeepSound();

    const selectedSoundName =
      soundType === "custom"
        ? customAudioName || "Custom Track"
        : PRESET_SOUNDS.find((s) => s.id === soundType)?.name || "Alert Ringtone";

    const newAlarmObj: SystemAlarm = {
      id: Math.random().toString(36).substring(2, 9),
      time: newTime,
      label: newLabel.trim() || "Alarm",
      active: true,
      repeat: selectedRepeat,
      sound: soundType,
      soundName: selectedSoundName,
      customAudioData: soundType === "custom" ? customAudioData : undefined,
    };

    onAddAlarm(newAlarmObj);

    // Reset fields
    setNewLabel("");
    setSelectedRepeat([]);
    setSoundType("default");
    setCustomAudioName("");
    setCustomAudioData("");
  };

  return (
    <div id="alarm_manager_container" className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-wide text-white glow-violet">Alarms (অ্যালার্ম)</h2>
          <p className="text-xs text-gray-400 font-light">
            Set custom recurring wake times, upload your favorite tracks, or pick synthesized chords
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Side: Create form panel */}
        <form
          onSubmit={handleSaveAlarm}
          className="lg:col-span-5 glass-panel p-5 rounded-2xl border border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800/40 text-violet-400 font-bold text-sm">
            <Plus className="h-4.5 w-4.5" /> ADD NEW ALARM
          </div>

          {/* Time Picker input */}
          <div className="space-y-1.5">
            <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider">Alarm Set Time</label>
            <input
              id="alarm_time_input"
              type="time"
              required
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full text-center font-mono text-3xl font-extrabold tracking-wide py-1.5 bg-slate-950/80 rounded-xl border border-slate-800 text-teal-400 focus:outline-none focus:border-teal-400 focus:ring-1 focus:ring-teal-400/20"
            />
          </div>

          {/* Custom Label */}
          <div className="space-y-1.5">
            <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider">Custom Label</label>
            <input
              id="alarm_label_input"
              type="text"
              placeholder="e.g. Wakeup, Gym, Tea break..."
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              className="w-full px-3.5 py-2 text-xs text-white bg-slate-900/60 rounded-xl border border-slate-800 focus:outline-none focus:border-violet-500 transition-all font-sans"
            />
          </div>

          {/* Weekday Repeater Selection */}
          <div className="space-y-1.5">
            <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider">Repeat Schedule</label>
            <div className="flex items-center justify-between gap-1 mt-1">
              {WEEKDAYS.map((day) => {
                const isSelected = selectedRepeat.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDayToggle(day)}
                    className={`flex-1 py-1.5 text-center text-xxs font-bold rounded-lg border transition-all ${
                      isSelected
                        ? "bg-violet-500 text-slate-950 border-violet-500"
                        : "bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    {day[0]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Core Sound Type selector (Includes Custom Audio from Phone files) */}
          <div className="space-y-2.5 pt-1">
            <label className="text-xxs text-slate-400 font-bold uppercase tracking-wider block">Alarm Tone (গান নির্বাচন)</label>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_SOUNDS.map((sound) => {
                const isSelected = soundType === sound.id;
                return (
                  <button
                    key={sound.id}
                    type="button"
                    onClick={() => {
                      playBeepSound();
                      setSoundType(sound.id);
                    }}
                    className={`p-2 rounded-xl text-left border text-xxs transition-all ${
                      isSelected
                        ? "bg-teal-500/10 border-teal-500 text-teal-300"
                        : "bg-slate-950/40 border-slate-800/80 text-slate-400 hover:border-slate-700 hover:text-white"
                    }`}
                  >
                    <Volume2 className="h-3.5 w-3.5 mb-1.5" />
                    <div className="font-semibold block truncate">{sound.name}</div>
                  </button>
                );
              })}
            </div>

            {/* Selector Option for Custom Audio from Phone files */}
            <div className="pt-1.5">
              <input
                type="file"
                ref={fileInputRef}
                accept="audio/*"
                onChange={handleCustomAudioUpload}
                className="hidden"
                id="alarm_file_input"
              />
              <button
                type="button"
                onClick={() => {
                  playBeepSound();
                  fileInputRef.current?.click();
                }}
                className={`w-full flex items-center justify-center gap-2 py-2 border rounded-xl text-xs transition-all ${
                  soundType === "custom"
                    ? "bg-pink-500/15 border-pink-500 text-pink-300"
                    : "bg-slate-900/40 border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <FileAudio className="h-4 w-4" />
                {soundType === "custom" ? (
                  <span className="font-semibold truncate max-w-xs">{customAudioName || "Custom Track Selected"}</span>
                ) : (
                  <span>Upload track from phone (ফাইল থেকে অডিও)</span>
                )}
              </button>
            </div>
          </div>

          <button
            id="alarm_save_submit_btn"
            type="submit"
            className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs tracking-wider rounded-xl shadow-lg hover:shadow-violet-600/20 uppercase transition-all duration-300 active:scale-95 flex items-center justify-center gap-1.5"
          >
            <Save className="h-4 w-4" /> SAVE ALARM (সেট করুন)
          </button>
        </form>

        {/* Right Side: Active Alarms list */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800/40">
            <span className="text-xs font-bold text-slate-400 tracking-wider uppercase">Active Reminders</span>
            <span className="text-xxs font-mono text-slate-500">{alarms.length} Alerts Configured</span>
          </div>

          {alarms.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-slate-800 rounded-2xl bg-slate-950/25">
              <Clock className="h-10 w-10 text-slate-600 animate-pulse mb-3" />
              <p className="text-slate-400 font-medium text-sm">No alarms configured yet</p>
              <p className="text-slate-500 text-xs mt-1 max-w-xs">
                Configure wake times or let Clock AI design an alarm based on your custom routines automatically!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence initial={false}>
                {alarms.map((al) => {
                  return (
                    <motion.div
                      layout
                      key={al.id}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -15 }}
                      className={`relative overflow-hidden glass-panel p-4.5 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                        al.active
                          ? "border-slate-800 hover:border-violet-500/20"
                          : "border-slate-900 opacity-60"
                      }`}
                    >
                      <div className="space-y-1 flex-grow">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-2xl font-black text-white">{al.time}</span>
                          <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full ${
                             al.active ? "bg-teal-500/10 text-teal-400" : "bg-slate-800 text-slate-500"
                          }`}>
                            {al.active ? "Enabled" : "Off"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs">
                          <span className="font-semibold text-slate-200">{al.label}</span>
                          <span className="text-slate-500">•</span>
                          <span className="text-teal-400 font-light truncate max-w-[140px] md:max-w-xs flex items-center gap-1">
                            <Volume2 className="h-3 w-3" /> {al.soundName}
                          </span>
                        </div>

                        {al.repeat.length > 0 && (
                          <div className="flex items-center gap-1.5 mt-2">
                            {WEEKDAYS.map((day) => {
                              const matches = al.repeat.includes(day);
                              return (
                                <span
                                  key={day}
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                    matches
                                      ? "bg-violet-500/10 text-violet-400 border border-violet-500/20"
                                      : "text-slate-600"
                                  }`}
                                >
                                  {day[0]}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Toggles & deletion */}
                      <div className="flex items-center gap-3">
                        {/* On/Off checkbox layout */}
                        <div className="relative inline-flex items-center cursor-pointer">
                          <input
                            id={`alarm_status_toggle_${al.id}`}
                            type="checkbox"
                            checked={al.active}
                            onChange={() => {
                              playBeepSound();
                              onToggleAlarm(al.id);
                            }}
                            className="sr-only peer"
                          />
                          <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500 peer-checked:after:bg-slate-950" />
                        </div>

                        {/* Delete button */}
                        <button
                          id={`erase_alarm_${al.id}`}
                          onClick={() => {
                            playBeepSound();
                            onDeleteAlarm(al.id);
                          }}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete Alarm"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
