import React, { useState, useEffect, useRef } from "react";
import { ChatMessage, SystemAlarm, WorldClockItem, SleepLog } from "../types";
import { Sparkles, Send, Mic, Volume2, VolumeX, RefreshCw, Smartphone, Code } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { playBeepSound } from "../utils/audioEngine";

interface ClockAIProps {
  chatHistory: ChatMessage[];
  alarms: SystemAlarm[];
  worldClocks: WorldClockItem[];
  sleepLogs: SleepLog[];
  onSendMessage: (text: string) => Promise<void>;
  onTriggerAction: (action: { type: string; [key: string]: any }) => void;
  onClearHistory: () => void;
}

const QUICK_PROMPTS = [
  "Set alarm for 06:15 AM",
  "Add Tokyo to world clock",
  "Analyze sleep patterns",
  "Start stopwatch",
];

export default function ClockAI({
  chatHistory,
  alarms,
  worldClocks,
  sleepLogs,
  onSendMessage,
  onTriggerAction,
  onClearHistory,
}: ClockAIProps) {
  const [inputText, setInputText] = useState("");
  const [isPending, setIsPending] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);

  // Auto scroll to message bottom
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [chatHistory, isPending]);

  // Voice Speech Synthesizer (TTS) triggers
  const speakResponse = (text: string) => {
    if (!ttsEnabled || !window.speechSynthesis) return;
    try {
      // Cancel previous speakings
      window.speechSynthesis.cancel();
      // Remove symbols or code tags for seamless read
      const cleanText = text.replace(/[*#`_\-\[\]]/g, "");
      const utterance = new SpeechSynthesisUtterance(cleanText);
      
      // Auto deduce Bengali voice if text contains Bengali characters
      const containsBengali = /[\u0980-\u09FF]/.test(cleanText);
      if (containsBengali) {
        utterance.lang = "bn-IN";
      } else {
        utterance.lang = "en-US";
      }
      utterance.pitch = 1.05;
      utterance.rate = 1.0;
      window.speechSynthesis.speak(utterance);
    } catch (err) {
      console.warn("TTS narration aborted", err);
    }
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim() || isPending) return;
    playBeepSound();
    setInputText("");
    setIsPending(true);

    try {
      await onSendMessage(textToSend);
    } catch (e) {
      console.error(e);
    } finally {
      setIsPending(false);
    }
  };

  // Speak when new message from model arrives
  useEffect(() => {
    if (chatHistory.length > 0) {
      const lastMsg = chatHistory[chatHistory.length - 1];
      if (lastMsg.role === "model") {
        speakResponse(lastMsg.text);
      }
    }
  }, [chatHistory]);

  return (
    <div id="clock_ai_section" className="flex flex-col h-[520px] glass-panel rounded-2xl border border-slate-800/80 overflow-hidden shadow-2xl relative">
      {/* Glow highlight headers */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-violet-500 via-teal-500 to-pink-500" />

      {/* Head */}
      <div className="flex items-center justify-between px-5 py-4 bg-slate-950/60 border-b border-slate-800/50">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-xl bg-violet-500/10 text-violet-400 animate-pulse">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white leading-tight">Clock AI assistant</h3>
            <span className="text-[10px] text-teal-400 font-semibold uppercase animate-pulse">Online & Ready</span>
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2">
          {/* TTS Toggler */}
          <button
            id="ai_toggle_tts_btn"
            onClick={() => {
              playBeepSound();
              setTtsEnabled(!ttsEnabled);
            }}
            className={`p-2 rounded-xl transition-all ${
              ttsEnabled ? "text-teal-400 bg-teal-500/10" : "text-slate-500 bg-slate-900/60"
            }`}
            title={ttsEnabled ? "Deactivate Voice Output" : "Activate Voice Output"}
          >
            {ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          {/* Clear history */}
          <button
            id="ai_clear_history_btn"
            onClick={() => {
              playBeepSound();
              onClearHistory();
            }}
            className="p-2 rounded-xl text-slate-400 hover:text-white bg-slate-900/60 transition-colors"
            title="Clear Chat Logs"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Message Grid */}
      <div
        ref={containerRef}
        className="flex-grow p-4 overflow-y-auto space-y-4 bg-slate-950/30"
      >
        {chatHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center h-full max-w-sm mx-auto space-y-4 select-none">
            <div className="p-3 bg-violet-600/10 text-violet-400 rounded-2xl filter drop-shadow-[0_0_15px_rgba(139,92,246,0.3)] animate-float">
              <Sparkles className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-white">Ask anything to Clock AI</h4>
              <p className="text-xs text-slate-400 leading-relaxed font-light">
                "অ্যালার্ম সকাল ৭ টায় সেট করো", "টোকিওর সময় দেখাও", "আমার ঘুমের প্যাটার্ন বিশ্লেষণ করো"!
                I speak all languages and can control the clock commands for you on the fly.
              </p>
            </div>
          </div>
        ) : (
          chatHistory.map((item) => {
            const isUser = item.role === "user";
            return (
              <div
                key={item.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"} items-end gap-1.5`}
              >
                {!isUser && (
                  <div className="w-6 h-6 rounded-lg bg-violet-600/20 text-violet-400 flex items-center justify-center text-[11px] font-black shrink-0">
                    AI
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs font-sans ${
                    isUser
                      ? "bg-violet-600 text-white rounded-br-none"
                      : "bg-slate-900/90 text-slate-100 border border-slate-800/80 rounded-bl-none"
                  }`}
                >
                  {/* Message body */}
                  <div className="whitespace-pre-wrap leading-relaxed">{item.text}</div>

                  {/* Logged actions if executed */}
                  {item.executedActions && item.executedActions.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-slate-800 flex flex-col gap-1">
                      {item.executedActions.map((ax, idx) => (
                        <div key={idx} className="flex items-center gap-1.5 text-teal-400 font-mono text-[9px]">
                          <Code className="h-3 w-3 inline" /> Action Activated: {ax.type} {ax.details && `(${ax.details})`}
                        </div>
                      ))}
                    </div>
                  )}

                  <span className="block text-[8px] text-right font-light text-slate-500 mt-1 uppercase font-mono tracking-wider">
                    {item.timestamp}
                  </span>
                </div>
              </div>
            );
          })
        )}

        {isPending && (
          <div className="flex justify-start items-end gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-violet-600/20 text-violet-400 flex items-center justify-center text-[10px] font-black shrink-0 animate-bounce">
              AI
            </div>
            <div className="bg-slate-900/90 text-slate-300 border border-slate-800 rounded-2xl rounded-bl-none px-4 py-2.5 text-xs font-mono tracking-tight">
              Clock AI is processing commands...
            </div>
          </div>
        )}
      </div>

      {/* Suggested Quick Prompt Chips */}
      {chatHistory.length === 0 && (
        <div className="px-4 py-2 bg-slate-950/40 border-t border-slate-900 flex flex-wrap gap-1.5">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSend(prompt)}
              className="px-2.5 py-1 text-[10px] text-slate-400 hover:text-white bg-slate-900/80 border border-slate-800 hover:border-violet-500/20 rounded-lg transition-all"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Input panel bar */}
      <div className="p-3 bg-slate-950/60 border-t border-slate-800/60 flex items-center gap-2">
        <input
          id="ai_chat_text_input"
          type="text"
          placeholder="Ask AI... (type anything here)"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              handleSend(inputText);
            }
          }}
          disabled={isPending}
          className="flex-grow pl-3 pr-2 py-2 text-xs text-white bg-slate-900/60 border border-slate-800 rounded-xl focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500/40 disabled:opacity-50 transition-all font-sans"
        />

        <button
          id="ai_submit_send_btn"
          onClick={() => handleSend(inputText)}
          disabled={!inputText.trim() || isPending}
          className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white transition-all transform active:scale-95 disabled:opacity-40 disabled:scale-100"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
