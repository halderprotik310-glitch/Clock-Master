import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";
const PORT = 3000;

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Route for Clock AI assistant
  app.post("/api/clock-ai", async (req, res) => {
    try {
      const { message, chatHistory = [], systemContext = "" } = req.body;

      if (!message) {
        return res.status(400).json({ error: "Message is required" });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "GEMINI_API_KEY is not configured in Secrets. Please configure it in Settings > Secrets.",
        });
      }

      // Prepare system instructions incorporating the current clock state and user preferences
      const baseSystemInstruction = `You are "Clock AI", the intelligent brain of "Clock master" (designed by BY PROTIK PRO).
Your role is to chat with the user in whichever language they speak (especially Bengali, English, or others) and perform smart app actions.
You are extremely polite, clever, and helpful. You analyze user questions and return:
1. A conversational "reply" in the user's language.
2. A list of "actions" (if the user requested an action like setting alarms, stopwatches, timers, world clocks, or analyzing sleep patterns).

Current App State Context:
${systemContext}

When requested, you must perform valid commands.
Example mappings:
- "set alarm at 7 am" -> { type: "SET_ALARM", time: "07:00", label: "Morning alarm" }
- "stopwatch start" -> { type: "START_STOPWATCH" }
- "stop watch reset or stop" -> { type: "STOP_STOPWATCH" }
- "set a timer for 5 minutes" -> { type: "SET_TIMER", durationSec: 300 }
- "show time in Tokyo" or "add New York clock" -> { type: "ADD_WORLD_CLOCK", city: "Tokyo" }
- "analyze my sleep pattern" or "ঘুমের প্যাটার্ন বিশ্লেষণ করো" -> You see the logged sleep items in the App State Context, analyze their sleep consistency, latency, average duration, and suggest or automatically set an optimal, healthy wake-up alarm time based on their patterns! For sleep analysis, output { type: "SET_ALARM", ...} with the suggested optimal alarm time, and explain in your reply why this is perfect for them.

Please stick to the schemas requested.`;

      // Construct content format for Gemini generateContent standard
      // Gemini expects: [
      //   { role: 'user', parts: [{ text: "..." }] },
      //   { role: 'model', parts: [{ text: "..." }] },
      // ]
      const contents = [];

      // Add relevant history if any
      for (const turn of chatHistory) {
        contents.push({
          role: turn.role,
          parts: [{ text: turn.text }],
        });
      }

      // Add current message
      contents.push({
        role: "user",
        parts: [{ text: message }],
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents,
        config: {
          systemInstruction: baseSystemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "Generates a natural-sounding, helpful response back to the user in their preferred language.",
              },
              actions: {
                type: Type.ARRAY,
                description: "The actions to perform on the application. Return empty if no action is needed.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: {
                      type: Type.STRING,
                      description: "Type of action to trigger. Support: 'SET_ALARM', 'START_STOPWATCH', 'STOP_STOPWATCH', 'SET_TIMER', 'ADD_WORLD_CLOCK'.",
                    },
                    time: {
                      type: Type.STRING,
                      description: "Time in 24-hour style 'HH:MM'. Required for SET_ALARM.",
                    },
                    label: {
                      type: Type.STRING,
                      description: "Label for the alarm (e.g. 'Yoga Class').",
                    },
                    durationSec: {
                      type: Type.INTEGER,
                      description: "Duration of timer in seconds.",
                    },
                    city: {
                      type: Type.STRING,
                      description: "City or country to display in the world clock.",
                    },
                  },
                  required: ["type"],
                },
              },
            },
            required: ["reply"],
          },
        },
      });

      const resultText = response.text || "{}";
      const parsed = JSON.parse(resultText);

      res.json(parsed);
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: error.message || "Something went wrong in Clock AI" });
    }
  });

  // Serve static assets and compile web files in dev or prod
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html for unknown SPA routes
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://localhost:${PORT}`);
  });
}

startServer();
