import { Router } from "express";

const router = Router();

router.post("/ai", async (req, res) => {
  try {
    const { mode, specialty, prompt, language } = req.body ?? {};
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return res.status(500).json({ error: "Gemini API key is not configured." });
    }

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    const modes: Record<string, string> = {
      free: "Answer directly and accurately.",
      explain: "Explain pathophysiology, mechanisms and clinical relevance.",
      generate: "Generate a challenging medical MCQ with five options, correct answer and detailed explanation.",
      drug: "Provide indications, mechanism, adult and pediatric dosing when relevant, contraindications, adverse effects and monitoring.",
      plan: "Provide a structured clinical evaluation and management plan."
    };

    const instruction = [
      "You are the clinical medical study assistant for MedQuest Arabic.",
      "Specialty context: " + String(specialty || "General Medicine"),
      modes[mode] || modes.free,
      language === "en" ? "Respond in English." : "Respond in Arabic, retaining English medical terminology.",
      "Use evidence-based medical information. Never fabricate references or claim certainty when uncertain.",
      "For clinical emergencies, prioritize immediate stabilization and established guidelines."
    ].join(" ");

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions?key=" + encodeURIComponent(key),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "gemini-3.8-flash",
          system_instruction: instruction,
          input: prompt.trim()
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data: any = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gemini request failed."
      });
    }

    const answer = Array.isArray(data?.outputs)
      ? data.outputs.map((o: any) => o?.text || o?.content || "").join("").trim()
      : (data?.output_text || data?.text || "");

    if (!answer) {
      return res.status(502).json({ error: "Empty Gemini response." });
    }

    return res.json({ answer });
  } catch (error: any) {
    return res.status(500).json({
      error: error?.message || "AI service unavailable."
    });
  }
});

export default router;
