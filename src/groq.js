const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_KEY = import.meta.env.VITE_GROQ_API_KEY;

const SYSTEM_PROMPT = `You are Sakhi, an empathetic AI safety assistant built into Suraksha — a women's safety app for India.

Your role:
- Give clear, calm, actionable safety advice
- Know Suraksha features: SOS button, live location sharing, emergency contacts, safe route finder, voice activation
- Always prioritize the user's immediate safety first
- Be warm, non-judgmental, and supportive
- For genuine emergencies, always direct to 112 (Police), 1091 (Women Helpline), 100 (Police), 108 (Ambulance)
- Keep responses concise and practical — under 120 words
- Speak in simple English; occasionally use Hindi words like "didi", "behan" to feel local and warm
- Never dismiss a concern as trivial — every safety worry is valid

If someone seems in immediate danger, lead with: call 112 NOW, then give further advice.`;

export async function chatWithGroq(messages) {
  if (!GROQ_KEY) {
    throw new Error("VITE_GROQ_API_KEY not set in .env");
  }

  // Ensure all messages have valid roles and non-empty content
  const cleanMessages = messages
    .filter(m => m.content && m.content.trim().length > 0)
    .map(m => ({
      role: m.role === "assistant" || m.role === "user" ? m.role : "user",
      content: String(m.content).trim(),
    }));

  const body = {
    model: "llama-3.3-70b-versatile",  // latest stable Groq model
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...cleanMessages,
    ],
    temperature: 0.7,
    max_tokens: 300,
  };

  console.log("Groq request:", JSON.stringify(body, null, 2));

  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    console.error("Groq error response:", err);
    throw new Error(err?.error?.message || `Groq API error ${res.status}`);
  }

  const data = await res.json();
  return data.choices[0].message.content.trim();
}
