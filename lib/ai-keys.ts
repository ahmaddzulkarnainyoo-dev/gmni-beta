import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export type ProviderAiRadar = "OPENAI" | "GROQ" | "OPENROUTER" | "GOOGLE";

export const PROVIDER_AI_RADAR: Record<
  ProviderAiRadar,
  { label: string; modelDefault: string }
> = {
  OPENAI: { label: "OpenAI", modelDefault: "gpt-4o-mini" },
  GROQ: { label: "Groq", modelDefault: "openai/gpt-oss-20b" },
  OPENROUTER: { label: "OpenRouter", modelDefault: "openai/gpt-4o-mini" },
  GOOGLE: { label: "Google AI Studio", modelDefault: "gemini-3.5-flash" },
};

function encryptionKey(): Buffer {
  const encoded = process.env.RADAR_ENCRYPTION_KEY;
  if (!encoded) throw new Error("RADAR_ENCRYPTION_KEY belum dikonfigurasi.");
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32) {
    throw new Error("RADAR_ENCRYPTION_KEY harus berupa base64 dari 32 byte.");
  }
  return key;
}

/** Safe readiness check for UI/API status; never exposes the secret itself. */
export function radarEncryptionReady(): boolean {
  try {
    encryptionKey();
    return true;
  } catch {
    return false;
  }
}

export function enkripsiApiKey(apiKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(apiKey, "utf8"),
    cipher.final(),
  ]);
  return [
    "v1",
    iv.toString("base64url"),
    cipher.getAuthTag().toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(":");
}

export function dekripsiApiKey(encrypted: string): string {
  const [version, ivText, tagText, ciphertextText, extra] = encrypted.split(":");
  if (version !== "v1" || !ivText || !tagText || !ciphertextText || extra) {
    throw new Error("Format API key terenkripsi tidak valid.");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    Buffer.from(ivText, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

type PesanProvider = {
  system: string;
  user: string;
  json?: boolean;
  maxOutputTokens?: number;
};

export async function panggilProviderAi(
  provider: ProviderAiRadar,
  model: string,
  apiKey: string,
  pesan: PesanProvider,
): Promise<string> {
  const endpoint =
    provider === "OPENAI"
      ? "https://api.openai.com/v1/chat/completions"
      : provider === "GROQ"
        ? "https://api.groq.com/openai/v1/chat/completions"
        : provider === "OPENROUTER"
          ? "https://openrouter.ai/api/v1/chat/completions"
          : `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const headers: Record<string, string> = {
    "content-type": "application/json",
    accept: "application/json",
  };
  let body: Record<string, unknown>;

  if (provider === "GOOGLE") {
    headers["x-goog-api-key"] = apiKey;
    body = {
      systemInstruction: { parts: [{ text: pesan.system }] },
      contents: [{ role: "user", parts: [{ text: pesan.user }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: pesan.maxOutputTokens ?? 2500,
        ...(pesan.json ? { responseMimeType: "application/json" } : {}),
      },
    };
  } else {
    headers.authorization = `Bearer ${apiKey}`;
    body = {
      model,
      messages: [
        { role: "system", content: pesan.system },
        { role: "user", content: pesan.user },
      ],
      temperature: 0.2,
      max_tokens: pesan.maxOutputTokens ?? 2500,
      ...(pesan.json ? { response_format: { type: "json_object" } } : {}),
    };
    if (provider === "OPENROUTER") {
      headers["http-referer"] = process.env.NEXTAUTH_URL ?? "http://localhost";
      headers["x-title"] = "info Marhaen Radar";
    }
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Error("AI_TIMEOUT");
    }
    throw new Error("AI_UNAVAILABLE");
  }

  const raw = await response.text();
  if (raw.length > 500_000) throw new Error("AI_RESPONSE_TOO_LARGE");
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new Error("AI_INVALID_RESPONSE");
  }
  if (!response.ok) {
    const status = response.status;
    const providerError = data.error as
      | { code?: unknown; message?: unknown; status?: unknown }
      | string
      | undefined;
    const providerMessage =
      typeof providerError === "string"
        ? providerError
        : typeof providerError?.message === "string"
          ? providerError.message
          : "";
    const providerCode =
      typeof providerError === "object" && providerError !== null &&
      typeof providerError.code === "string"
        ? providerError.code
        : typeof providerError === "object" && providerError !== null &&
            typeof providerError.status === "string"
          ? providerError.status
          : "";
    const diagnosis = `${providerCode} ${providerMessage}`.toLowerCase();
    if (/model[_ ]not[_ ]found|model.*(not found|does not exist|unsupported|not supported|invalid|decommissioned|no endpoints)/i.test(diagnosis) || status === 404) {
      throw new Error("AI_MODEL_INVALID");
    }
    if (/api.?key|credential|unauthenticated|invalid[_ ]api[_ ]key/i.test(diagnosis) || status === 401) {
      throw new Error("AI_KEY_INVALID");
    }
    if (status === 403) throw new Error("AI_ACCESS_DENIED");
    if (status === 429) throw new Error("AI_RATE_LIMIT");
    if (status === 400) throw new Error("AI_REQUEST_INVALID");
    throw new Error("AI_UNAVAILABLE");
  }

  if (provider === "GOOGLE") {
    const candidates = data.candidates as
      | Array<{ content?: { parts?: Array<{ text?: string }> } }>
      | undefined;
    const text = candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("");
    if (!text) throw new Error("AI_INVALID_RESPONSE");
    return text;
  }

  const choices = data.choices as
    | Array<{
        message?: {
          content?: string | Array<{ text?: string }>;
          reasoning_content?: string;
        };
      }>
    | undefined;
  const message = choices?.[0]?.message;
  const content = message?.content ?? message?.reasoning_content;
  const text =
    typeof content === "string"
      ? content
      : content?.map((part) => part.text ?? "").join("");
  if (!text) throw new Error("AI_INVALID_RESPONSE");
  return text;
}

export async function ujiKoneksiAi(
  provider: ProviderAiRadar,
  model: string,
  apiKey: string,
): Promise<void> {
  await panggilProviderAi(provider, model, apiKey, {
    system: "Reply with exactly: OK",
    user: "Connection test. Reply with exactly: OK",
    // Reasoning models can spend the first tokens on hidden reasoning. Give
    // the probe enough budget to always emit an assistant message.
    maxOutputTokens: 128,
  });
}

export function providerAiValid(value: unknown): value is ProviderAiRadar {
  return typeof value === "string" && Object.hasOwn(PROVIDER_AI_RADAR, value);
}
