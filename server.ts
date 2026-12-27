import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));

  // Health check endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", hasApiKey: !!process.env.GEMINI_API_KEY });
  });

  // Geocoding Search Endpoint (Search Indian districts, towns, mandis)
  app.get("/api/weather/search", async (req, res) => {
    try {
      const query = (req.query.q as string) || "";
      if (!query.trim()) {
        return res.json({ results: [] });
      }
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=8&language=en&format=json`
      );
      if (!response.ok) {
        return res.status(response.status).json({ error: "Geocoding service unavailable" });
      }
      const data = await response.json();
      const results = (data.results || []).map((item: any) => ({
        name: item.name,
        state: item.admin1 || item.admin2 || "",
        country: item.country || "India",
        latitude: item.latitude,
        longitude: item.longitude,
        elevation: item.elevation
      }));
      return res.json({ results });
    } catch (err: any) {
      console.error("Geocoding Error:", err);
      return res.status(500).json({ error: "Failed to search location" });
    }
  });

  // Weather Forecast Endpoint (Current + Hourly + 7-Day Daily)
  app.get("/api/weather/forecast", async (req, res) => {
    try {
      const lat = req.query.lat || "21.1458"; // default to Nagpur agricultural hub
      const lon = req.query.lon || "79.0882";
      
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max&timezone=auto&forecast_days=7`;
      
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: "Weather forecast provider unavailable" });
      }
      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      console.error("Weather API Error:", err);
      return res.status(500).json({ error: "Failed to fetch weather forecast" });
    }
  });

  // Weather & Soil Advisory Endpoint (Meteorological + Multi-depth Soil Telemetry + ET0)
  app.get("/api/weather/soil-advisory", async (req, res) => {
    try {
      const latRaw = Number(req.query.lat ?? 21.1458);
      const lonRaw = Number(req.query.lon ?? 79.0882);

      if (
        !Number.isFinite(latRaw) ||
        !Number.isFinite(lonRaw) ||
        latRaw < -90 ||
        latRaw > 90 ||
        lonRaw < -180 ||
        lonRaw > 180
      ) {
        return res.status(400).json({ error: "Invalid latitude or longitude coordinates" });
      }

      const lat = latRaw.toFixed(4);
      const lon = lonRaw.toFixed(4);

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,is_day,cloud_cover,surface_pressure` +
        `&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,soil_temperature_0cm,soil_temperature_6cm,soil_temperature_18cm,soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_moisture_3_to_9cm,soil_moisture_9_to_27cm,et0_fao_evapotranspiration,vapour_pressure_deficit` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,uv_index_max,et0_fao_evapotranspiration,sunrise,sunset` +
        `&timezone=auto&forecast_days=7`;

      const response = await fetch(url);
      if (!response.ok) {
        return res.status(response.status).json({ error: "Agromet telemetry provider unavailable" });
      }
      const data = await response.json();
      return res.json(data);
    } catch (err: any) {
      console.error("Soil Advisory API Error:", err);
      return res.status(500).json({ error: "Failed to fetch weather and soil telemetry" });
    }
  });

  // AI Chat & Agricultural Query Answer Endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, language = "English", history = [], cropContext } = req.body;

      if (!message || typeof message !== "string") {
        return res.status(400).json({ error: "Message string is required" });
      }

      const client = getAiClient();

      // If Gemini API Key is available, use Gemini 3.7 Flash for deep, expert agronomic intelligence
      if (client) {
        const systemInstruction = `You are a certified senior agricultural scientist, master agronomist, and expert farmer advisor assisting farmers and growers.
Language Requirement: Please respond in ${language}. If requested in an Indian regional language (like Hindi, Marathi, Telugu, Tamil, Gujarati, Bengali, Punjabi, Kannada), provide natural, fluent, and highly practical agricultural advice with clear terms.
Tone & Approach:
- Practical, friendly, authoritative, and direct.
- Give concrete, actionable dosage guidelines (e.g., gm/L or ml/L of water), application timings (early morning / late evening), and soil/weather precautions.
- Provide both organic/natural IPM (Integrated Pest Management) alternatives (like Neem oil, Trichoderma, Jeevamrit) and approved chemical options when disease/pest treatments are discussed.
- Use clear bullet points and bold section headers for easy reading on mobile/field devices.
${cropContext ? `Current Crop/Context Under Discussion: ${cropContext}` : ""}`;

        // Convert previous conversation turns if provided
        const contents: any[] = [];
        if (Array.isArray(history) && history.length > 0) {
          for (const item of history.slice(-6)) {
            if (item.content && item.role) {
              contents.push({
                role: item.role === "user" ? "user" : "model",
                parts: [{ text: item.content }],
              });
            }
          }
        }

        // Add current message
        contents.push({
          role: "user",
          parts: [{ text: message }],
        });

        const response = await client.models.generateContent({
          model: "gemini-3.7-flash",
          contents: contents,
          config: {
            systemInstruction,
            temperature: 0.7,
          },
        });

        const textResponse = response.text || "No response generated.";
        return res.json({
          reply: textResponse,
          source: "gemini-ai",
        });
      }

      // Fallback local agronomic intelligence engine if no API key is set
      const lower = message.toLowerCase();
      let fallbackAnswer = "";

      if (lower.includes("yellow") || lower.includes("leaf") || lower.includes("curling")) {
        fallbackAnswer = `**Diagnosis & Care Recommendation:**\n\n• **Possible Cause:** Nitrogen deficiency or early fungal/viral stress (such as leaf curl or thrips/whitefly damage).\n• **Immediate Action:** Spray *Neem Oil (5ml/L)* with mild soap solution to repel sucking pests.\n• **Nutrient Boost:** Apply balanced 19:19:19 foliar spray at 4-5 gm per liter during cool morning hours.\n• **Moisture:** Ensure uniform root zone moisture without waterlogging.`;
      } else if (lower.includes("fertilizer") || lower.includes("npk") || lower.includes("urea") || lower.includes("dap")) {
        fallbackAnswer = `**Fertilizer Management Best Practices:**\n\n• **Basal Dose:** Apply full Phosphorus (DAP/SSP) and 30-50% Potash (MOP) at planting.\n• **Split Nitrogen:** Divide Urea into 2-3 split applications at vegetative and pre-flowering stages to reduce leaching.\n• **Organic Enrichment:** Mix well-decomposed Farmyard Manure (FYM) or Vermicompost with *Trichoderma viride* (2 kg/acre).\n• **Micronutrients:** Apply Zinc Sulfate & Borax during active growth for flowering and boll/fruit formation.`;
      } else if (lower.includes("water") || lower.includes("irrigation") || lower.includes("drip")) {
        fallbackAnswer = `**Irrigation & Water Management:**\n\n• **Critical Stages:** Flowering and grain/fruit filling stages are most sensitive to moisture stress.\n• **Drip Schedule:** Operate drip systems early in the morning for 2-3 hours to minimize evaporation.\n• **Mulching:** Use organic straw or silver-black plastic mulch to conserve 40% soil moisture and suppress weeds.`;
      } else {
        fallbackAnswer = `**Agronomy Advisory:**\n\nFor best yield in your crops:\n• Regularly scout for early signs of pests on the undersides of leaves.\n• Maintain balanced soil N-P-K and pH between 6.0 and 7.5.\n• Follow crop rotation with legumes (like Chickpea or Green Gram) to naturally replenish soil nitrogen.\n• Feel free to ask specific questions about crop protection, dosage, planting schedules, or organic farming!`;
      }

      return res.json({
        reply: fallbackAnswer,
        source: "local-advisor",
      });
    } catch (err: any) {
      console.error("AI Chat API Error:", err);
      return res.status(500).json({
        error: err.message || "Failed to generate AI response",
      });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
