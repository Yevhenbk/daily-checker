import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { isDay } from "./day";
import type { Locale } from "./i18n";

const Invoice = z.object({
  is_invoice: z.boolean(),
  supplier: z.string().nullable(),
  invoice_number: z.string().nullable(),
  date: z.string().nullable(),
  total: z.number().nullable(),
  summary: z.string().nullable(),
});

export type InvoiceReading = {
  supplier?: string;
  number?: string;
  day?: string;
  amount?: number;
  note?: string;
};

const LANGUAGES: Record<Locale, string> = { es: "Spanish", uk: "Ukrainian", en: "English" };

function prompt(locale: Locale) {
  return `This photo was taken with a phone on a building site. It should show an invoice (factura), receipt (ticket) or bill, most likely Spanish. Read it and fill in the fields:

- supplier: the business that issued it and was paid (the seller), not the customer it is addressed to. Use its name as printed, such as the shop's brand.
- invoice_number: as printed.
- date: the issue date, as YYYY-MM-DD. Spanish dates are written day/month/year.
- total: the final amount paid, IVA included, as a number in euros (67.83, not "67,83 €"). When several totals appear, take the grand total of the whole document.
- summary: at most eight words in ${LANGUAGES[locale]} saying what was bought, such as "valves and copper fittings".

Use null for anything you can't read with confidence rather than guessing. If the photo shows no invoice, receipt or bill, set is_invoice to false.`;
}

/** Automatic reading needs an Anthropic API key on the server. */
export function canReadInvoices() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

/**
 * Reads an invoice photo (base64 JPEG). Returns what could be read, or null when
 * the photo isn't an invoice or nothing could be read. Throws on network/API errors.
 */
export async function readInvoice(jpegBase64: string, locale: Locale): Promise<InvoiceReading | null> {
  const client = new Anthropic({ timeout: 90_000, maxRetries: 1 });
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    // If a safety check declines the request, the API retries it on another model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Invoice) },
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: jpegBase64 } },
          { type: "text", text: prompt(locale) },
        ],
      },
    ],
  });

  const invoice = response.stop_reason === "refusal" ? null : response.parsed_output;
  if (!invoice?.is_invoice) return null;

  // The model's answer is data: keep only what is well formed.
  const clean = (text: string | null, max: number) => text?.trim().slice(0, max) || undefined;
  const reading: InvoiceReading = {
    supplier: clean(invoice.supplier, 80),
    number: clean(invoice.invoice_number, 60),
    day: invoice.date && isDay(invoice.date) ? invoice.date : undefined,
    amount:
      invoice.total !== null && Number.isFinite(invoice.total) && invoice.total >= 0 && invoice.total < 1e7
        ? Math.round(invoice.total * 100) / 100
        : undefined,
    note: clean(invoice.summary, 200),
  };
  return Object.values(reading).some((value) => value !== undefined) ? reading : null;
}
