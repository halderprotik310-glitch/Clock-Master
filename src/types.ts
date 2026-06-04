export interface SystemAlarm {
  id: string;
  time: string; // "HH:MM" e.g., "07:30"
  label: string;
  active: boolean;
  repeat: string[]; // ["Mon", "Tue", ...]
  sound: string; // "default" | "cyber" | "relax" | "reggae" | "custom"
  soundName: string;
  customAudioData?: string; // base64 encoded audio string if uploaded
  snoozedTimes?: number;
}

export interface WorldClockItem {
  id: string;
  city: string;
  country: string;
  timezone: string;
  offset: string;
}

export interface SleepLog {
  id: string;
  date: string; // "YYYY-MM-DD"
  bedtime: string; // "HH:MM"
  wakeTime: string; // "HH:MM"
  sleepDuration: number; // in hours
  quality: number; // 1 to 5
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  executedActions?: { type: string; details?: string }[];
}
