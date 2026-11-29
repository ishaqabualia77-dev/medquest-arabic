import { Router } from "express";

const router = Router();

router.post("/ai", async (req, res) => {
  try {
    const { mode, specialty, prompt, language } = req.body ?? {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(503).json({ error: "Gemini API key is not configured." });
    }

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required." });
    }

    if (prompt.length > 12000) {
      return res.status(413).json({ error: "Prompt is too long." });
    }

    const modes = {
      free: "Answer directly, accurately and concisely.",
      explain: "Explain the topic with pathophysiology, mechanisms and clinical relevance.",
      generate: "Generate a challenging medical study question with answers and explanation.",
      drug: "Provide medication indications, mechanism, dosing considerations, contraindications and monitoring.",
      plan: "Provide a structured step-by-step clinical evaluation and management plan."
    };

    const instruction = [
      "You are the clinical and medical study assistant of MedQuest Arabic.",
      "Specialty context: " + String(specialty || "General Medicine").slice(0, 150),
      modes[mode as keyof typeof modes] || modes.free,
      language === "en" ? "Respond in English." : "Respond in Arabic, retaining English medical terminology.",
      "Prioritize evidence-based medicine. Never invent references or claim certainty when uncertain.",
      "For clinical emergencies, emphasize immediate stabilization and applicable clinical guidelines.",
      "Educational support does not replace clinical judgment."
    ].join(" ");

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: instruction }] },
          contents: [{ parts: [{ text: prompt.trim() }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 4096 }
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gemini request failed."
      });
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map((part: any) => part.text || "")
      .join("")
      .trim();

    if (!answer) {
      return res.status(502).json({ error: "Gemini returned an empty response." });
    }

    return res.json({ answer });
  } catch (error: any) {
    return res.status(500).json({
      error: error?.name === "TimeoutError"
        ? "Gemini request timed out."
        : error?.message || "AI service failed."
    });
  }
});

export default router;
