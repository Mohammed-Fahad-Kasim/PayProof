import { GoogleGenAI, Type } from "@google/genai";
import type { Extraction } from "@/types/payproof";

export type ExtractedPayment = Omit<Extraction, "submissionId">;

const EMPTY_EXTRACTION: ExtractedPayment = {
  utr: null,
  amountPaise: null,
  payeeText: null,
  paidAt: null,
  app: null,
  confidence: 0,
};

const VALID_APPS = new Set<NonNullable<Extraction["app"]>>([
  "gpay",
  "phonepe",
  "paytm",
  "other",
]);

function sanitizeUtr(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/[^0-9]/g, "");
  if (digits.length === 12) return digits;
  return null;
}

function sanitizeAmountPaise(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return Math.round(value * 100);
}

function sanitizePayeeText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.slice(0, 160) : null;
}

function sanitizePaidAt(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toISOString();
}

function sanitizeApp(value: unknown): Extraction["app"] {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase() as NonNullable<Extraction["app"]>;
  return VALID_APPS.has(normalized) ? normalized : "other";
}

function sanitizeConfidence(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export async function extractPaymentFromScreenshot(
  imageBuffer: Buffer,
  mimeType: string
): Promise<ExtractedPayment> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.warn("GEMINI_API_KEY is not configured; skipping AI payment extraction.");
    return { ...EMPTY_EXTRACTION };
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          inlineData: {
            mimeType,
            data: imageBuffer.toString("base64"),
          },
        },
        {
          text: [
            "You are reading an Indian UPI payment confirmation screenshot (Google Pay / GPay, PhonePe, Paytm, BHIM, or another UPI app).",
            "Extract these fields accurately:",
            "- utr: the 12-digit UPI Transaction ID / UTR / Ref No (digits only, null if not clearly visible).",
            "- amountRupees: the exact payment amount paid in INR as a number (e.g. 299 or 299.5, null if not clearly visible).",
            "- payeeText: the exact recipient name or UPI ID shown as paid to (null if not visible).",
            "- paidAt: the payment date and time as an ISO-8601 timestamp using +05:30 IST offset if no timezone is shown (null if not visible).",
            "- app: one of gpay, phonepe, paytm, or other.",
            "- confidence: your confidence from 0.0 to 1.0 that the screenshot is a genuine, legible UPI payment confirmation and that the extracted values are accurate. Lower confidence if cropped, blurry, edited, or not a payment screenshot.",
            "Do not guess values that are not visible in the screenshot; use null instead.",
          ].join("\n"),
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            utr: { type: Type.STRING, nullable: true },
            amountRupees: { type: Type.NUMBER, nullable: true },
            payeeText: { type: Type.STRING, nullable: true },
            paidAt: { type: Type.STRING, nullable: true },
            app: {
              type: Type.STRING,
              nullable: true,
              enum: ["gpay", "phonepe", "paytm", "other"],
            },
            confidence: { type: Type.NUMBER },
          },
          required: ["utr", "amountRupees", "payeeText", "paidAt", "app", "confidence"],
        },
      },
    });

    const rawText = response.text?.trim();
    if (!rawText) {
      return { ...EMPTY_EXTRACTION };
    }

    const parsed = JSON.parse(rawText) as {
      utr?: unknown;
      amountRupees?: unknown;
      payeeText?: unknown;
      paidAt?: unknown;
      app?: unknown;
      confidence?: unknown;
    };

    return {
      utr: sanitizeUtr(parsed.utr),
      amountPaise: sanitizeAmountPaise(parsed.amountRupees),
      payeeText: sanitizePayeeText(parsed.payeeText),
      paidAt: sanitizePaidAt(parsed.paidAt),
      app: sanitizeApp(parsed.app),
      confidence: sanitizeConfidence(parsed.confidence),
    };
  } catch (error) {
    console.error(
      "Gemini payment extraction failed:",
      error instanceof Error ? error.message : error
    );
    return { ...EMPTY_EXTRACTION };
  }
}
