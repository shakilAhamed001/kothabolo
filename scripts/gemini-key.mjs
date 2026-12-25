// Asks Google whether a Gemini key really works, and explains the answer in simple words.
const address = process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com";

/** Repairs what easily goes wrong when you cannot see what you paste. */
export function tidyKey(text) {
  const key = text.trim().replace(/^[A-Z_]+[ \t]*=[ \t]*/, "").replace(/^(["'])(.*)\1$/, "$2");
  const half = key.slice(0, key.length / 2);
  return half && half + half === key ? half : key; // It was pasted twice.
}

function advice(status, reasons) {
  if (reasons.includes("FREE_TIER_VERIFICATION_REQUIRED")) {
    return "Google wants to check your phone number first. Open https://aistudio.google.com and follow its steps.";
  }
  if (status === 403) return "The key is real, but Google does not let it answer. Its own words above say why.";
  return `The key is not complete, or it was deleted. Click the copy button beside the key on Google's page.
    Do not select the key by hand, and paste it only once.
    If a fresh key is refused too, click "Create API key" again and choose a NEW project.`;
}

/** Returns null when the key works, or when Google cannot be asked. Otherwise the problem. */
export async function checkGeminiKey(key) {
  let response;
  try {
    response = await fetch(`${address}/v1beta/models/gemini-3.5-flash-lite:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Say OK." }] }],
        generationConfig: { maxOutputTokens: 200 },
      }),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    return null;
  }
  if (response.ok) return null;
  const error = (await response.json().catch(() => null))?.error ?? {};
  const reasons = (error.details ?? []).flatMap(({ reason }) => reason ?? []);
  const refused = [401, 403].includes(response.status) || reasons.includes("API_KEY_INVALID");
  if (!refused) return null; // For example, today's free limit is used up. The key itself is fine.
  const said = String(error.message ?? "no reason given").replaceAll(key, "…");
  return `    Google says: ${said} (${[response.status, ...reasons].join(", ")})
    KothaBolo received a key of ${key.length} characters that starts with ${key.slice(0, 3)}.
    ${advice(response.status, reasons)}`;
}
