import { isDay } from "./day";

/** What could be picked out of an invoice. Every field is a guess for the user to check. */
export type InvoiceReading = {
  supplier?: string;
  number?: string;
  day?: string;
  amount?: number;
  note?: string;
};

const MONTHS: Record<string, number> = {
  ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12,
};

// Words that sit on invoice lines that are not the seller's name.
const NOT_A_NAME =
  /factura|fra\b|ticket|tique|simplificada|fecha|nif|cif|n\.?i\.?f|tel[fé]?|tlf|calle|c\/|avda|avenida|plaza|carretera|parque|pol[ií]gono|cliente|direcci[oó]n|p[aá]g|www|http|@|iva|total|art[ií]culo|precio|cantidad|descripci[oó]n/i;

const pad = (n: number) => String(n).padStart(2, "0");

/** Amounts as printed: 67,83 · 67.83 · 1.234,56 · 1,234.56 */
function amountsIn(line: string): number[] {
  const found: number[] = [];
  for (const match of line.matchAll(/(?<![\d/.,-])(\d{1,3}(?:[.,\s]\d{3})*|\d+)[.,](\d{2})(?![\d/])/g)) {
    const value = Number(match[1].replace(/[.,\s]/g, "") + "." + match[2]);
    if (Number.isFinite(value) && value > 0 && value < 1e7) found.push(value);
  }
  return found;
}

/** Dates as printed on Spanish invoices: 25/11/2026 · 25-11-26 · 25.11.2026 · 25 noviembre 2026 */
function datesIn(line: string, today: string): string[] {
  const found: string[] = [];
  const add = (day: number, month: number, year: number) => {
    if (year < 100) year += 2000;
    const iso = `${year}-${pad(month)}-${pad(day)}`;
    if (year >= 2000 && isDay(iso) && iso <= today) found.push(iso);
  };
  for (const m of line.matchAll(/(?<!\d)(\d{1,2})\s?[/.-]\s?(\d{1,2})\s?[/.-]\s?(\d{4}|\d{2})(?!\d)/g)) add(+m[1], +m[2], +m[3]);
  for (const m of line.matchAll(/(?<!\d)(\d{1,2})\s*(?:de\s+)?([a-záéíóú]{3,10})\.?\s*(?:de\s+)?(\d{4})(?!\d)/gi)) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (month) add(+m[1], month, +m[3]);
  }
  return found;
}

/**
 * Picks the supplier, number, date and total out of an invoice's text as read by OCR.
 * The text is noisy, so this goes by what invoices usually look like: the seller's name near
 * the top, the total on or just under a line that says TOTAL, and so on.
 */
export function parseInvoiceText(text: string, today: string): InvoiceReading {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const reading: InvoiceReading = {};

  // The total: the largest amount on a line that says TOTAL, or, when that line holds only
  // headings, on the two lines below it, where tables put their figures. Failing that, the
  // largest amount. Cash handed over and change given back are not what was paid.
  const cash = /entregad|efectivo entr|cambio|devoluci|a devolver/i;
  const counted = lines.filter((line) => !cash.test(line));
  const nearTotal: number[] = [];
  counted.forEach((line, index) => {
    if (/total|importe|a pagar|tota1/i.test(line) && !/subtotal/i.test(line)) {
      const own = amountsIn(line);
      nearTotal.push(...(own.length ? own : counted.slice(index + 1, index + 3).flatMap(amountsIn)));
    }
  });
  const everywhere = counted.flatMap(amountsIn);
  const total = Math.max(...(nearTotal.length ? nearTotal : everywhere), 0);
  if (total > 0) reading.amount = Math.round(total * 100) / 100;

  // The date: one on a line that says "fecha" if there is one, else the first.
  const dated = lines.map((line) => ({ line, dates: datesIn(line, today) })).filter((entry) => entry.dates.length);
  let day = (dated.find((entry) => /fecha|f\. ?emisi/i.test(entry.line)) ?? dated[0])?.dates[0];
  // OCR often reads the slashes of 25/11/2026 as 7 or 1 ("25711120267"): as a last resort,
  // accept that shape when it makes a date from the past two years.
  if (!day) {
    const recent = String(Number(today.slice(0, 4)) - 2);
    for (const m of text.matchAll(/(?<!\d)([0-3]\d)[71/|]([01]\d)[71/|](20\d{2})/g)) {
      const iso = `${m[3]}-${m[2]}-${m[1]}`;
      if (isDay(iso) && iso <= today && m[3] >= recent) {
        day = iso;
        break;
      }
    }
  }
  if (day) reading.day = day;

  // The number: what follows "factura", "nº" or "ticket" (OCR often reads the F of FACTURA as E or P).
  for (const line of lines) {
    const match = line.match(
      /(?:[FEP]ACTURA(?:\s+SIMPLIFICADA)?|FRA\.?|TICKET|TIQUE|INVOICE|N[ºo°]\.?|NUM\.?|N[UÚ]MERO)\s*(?:N[ºo°.]*\s*)?[:#]?\s*([A-Z]{0,4}[-/]?\d[\w\-/.]{2,30})/i,
    );
    if (match) {
      reading.number = match[1].replace(/[.,;:]+$/, "");
      break;
    }
  }

  // The supplier: the first line near the top that reads like a name.
  for (const line of lines.slice(0, 12)) {
    const letters = line.replace(/[^A-Za-zÁÉÍÓÚÑÜáéíóúñü]/g, "").length;
    const hasWord = /[A-ZÁÉÍÓÚÑ]{3,}|[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{3,}/.test(line);
    if (hasWord && letters >= 4 && letters / line.replace(/\s/g, "").length >= 0.75 && !/\d{3}/.test(line) && !NOT_A_NAME.test(line)) {
      reading.supplier = line.replace(/^[^A-Za-zÁÉÍÓÚÑ]+|[^A-Za-zÁÉÍÓÚÑ.)]+$/g, "").slice(0, 80);
      break;
    }
  }

  return reading;
}
