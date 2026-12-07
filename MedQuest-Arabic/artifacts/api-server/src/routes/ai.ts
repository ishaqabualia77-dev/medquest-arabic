import { Router } from "express";

const router = Router();

router.post("/ai", async (req, res) => {
  try {
    const { mode, specialty, prompt, language } = req.body ?? {};
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return res.status(500).json({
        error: "Gemini API key is not configured."
      });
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
      language === "en"
        ? "Respond in English."
        : "Respond in Arabic, retaining English medical terminology.",
      "Use evidence-based medical information. Never fabricate references.",
      "For clinical emergencies, prioritize immediate stabilization and established guidelines."
    ].join(" ");

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
          store: false,
          system_instruction: instruction,
          input: prompt.trim()
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data: any = await response.json().catch(() => null);

    if (!response.ok) {
      const errorMessage =
        data?.error?.message ||
        data?.message ||
        `Gemini HTTP error ${response.status}`;

      console.error("Gemini API error:", response.status, errorMessage);

      return res.status(502).json({
        error: errorMessage
      });
    }

    const steps = Array.isArray(data?.steps) ? data.steps : [];

    const answer = steps
      .filter((step: any) => step?.type === "model_output")
      .flatMap((step: any) =>
        Array.isArray(step?.content) ? step.content : []
      )
      .filter((item: any) => item?.type === "text")
      .map((item: any) => item.text || "")
      .join("\n")
      .trim();

    const finalAnswer = answer || data?.output_text || "";

    if (!finalAnswer) {
      console.error(
        "Gemini returned no text. Status:",
        data?.status,
        "Step types:",
        steps.map((step: any) => step?.type)
      );

      return res.status(502).json({
        error: "Gemini returned no text. Status: " + String(data?.status || "unknown")
      });
    }

    return res.json({ answer: finalAnswer });

  } catch (error: any) {
    console.error("AI route error:", error);

    return res.status(500).json({
      error: error?.message || "AI service unavailable."
    });
  }
});

export default router;
