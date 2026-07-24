import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Body parser middleware
  app.use(express.json({ limit: "10mb" }));

  // API Route: Secure Server-Side Gemini Content Generation
  app.post("/api/generate", async (req, res) => {
    try {
      const { prompt } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Check request header first (user inputted key), then fall back to platform env variable
      const rawHeaderKey = req.headers["x-gemini-key"];
      const customKey = (typeof rawHeaderKey === "string" && rawHeaderKey.trim() !== "" && rawHeaderKey !== "null" && rawHeaderKey !== "undefined") ? rawHeaderKey.trim() : null;
      const apiKey = customKey || process.env.GEMINI_API_KEY;

      if (!apiKey) {
        return res.status(401).json({ 
          error: "Gemini API Key is missing. Please configure it in the settings panel." 
        });
      }

      // Candidate models for fast and intelligent reasoning according to official @google/genai SDK
      const modelsToTry = ["gemini-3.6-flash", "gemini-3.1-flash-lite", "gemini-flash-latest", "gemini-3.1-pro-preview"];
      let resultText = "";
      let lastError: any = null;
      let success = false;

      for (const modelName of modelsToTry) {
        let delay = 1000; // start with 1s delay
        const maxRetries = 2;

        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            console.log(`[Gemini Proxy] Requesting model: ${modelName} (Attempt ${attempt}/${maxRetries})`);
            
            // Initialize Google Gen AI client with appropriate key and required telemetry User-Agent header
            const ai = new GoogleGenAI({ 
              apiKey,
              httpOptions: {
                headers: {
                  'User-Agent': 'aistudio-build',
                }
              }
            });

            const response = await ai.models.generateContent({
              model: modelName,
              contents: prompt,
            });

            if (response && response.text) {
              resultText = response.text;
              success = true;
              console.log(`[Gemini Proxy] Success using model: ${modelName} on attempt ${attempt}`);
              break;
            } else {
              throw new Error("Received empty or malformed text response from Gemini API");
            }
          } catch (err: any) {
            lastError = err;
            const errMsg = err.message || String(err);
            console.warn(`[Gemini Proxy] Attempt ${attempt} on model ${modelName} failed. Error: ${errMsg}`);

            // If it is an authentication error, fail immediately
            if (errMsg.includes("401") || errMsg.includes("403") || errMsg.includes("API key not valid") || errMsg.includes("API_KEY_INVALID")) {
              console.error(`[Gemini Proxy] Encountered auth error: ${errMsg}`);
              throw err;
            }

            // Exponential backoff wait
            if (attempt < maxRetries) {
              console.log(`[Gemini Proxy] Retrying after ${delay}ms...`);
              await new Promise(resolve => setTimeout(resolve, delay));
              delay *= 2;
            }
          }
        }

        if (success) {
          break;
        }
        console.warn(`[Gemini Proxy] Model ${modelName} failed after all retries. Trying fallback...`);
      }

      if (!success) {
        throw lastError || new Error("All candidate models and retry attempts failed.");
      }

      return res.json({ text: resultText });
    } catch (error: any) {
      console.error("Gemini Proxy Error:", error);
      return res.status(500).json({ 
        error: error.message || "An error occurred while communicating with the Gemini API." 
      });
    }
  });

  // Serve static/compiled assets or mount Vite dev server
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting full-stack server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting full-stack server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Server startup failed:", err);
});
