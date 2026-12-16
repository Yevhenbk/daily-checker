import { parseInvoiceText, type InvoiceReading } from "@/lib/invoice-text";

type Reader = Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>>;
let reader: Promise<Reader> | null = null;

/**
 * Starts the text reader (OCR) in the browser. The first time it downloads its program
 * and Spanish language data, about 4 MB, which the browser then keeps; the photo itself
 * never leaves the phone. One reader is kept for the whole visit.
 */
function startReader() {
  reader ??= import("tesseract.js")
    .then(({ createWorker }) => createWorker("spa", 1))
    .catch((error) => {
      reader = null; // offline, say: try again next time
      throw error;
    });
  return reader;
}

/** Reads an invoice photo on the phone itself. Null when nothing useful could be picked out. */
export async function readOnDevice(photo: string, today: string): Promise<InvoiceReading | null> {
  const worker = await startReader();
  const { data } = await worker.recognize(photo);
  const reading = parseInvoiceText(data.text, today);
  return reading.amount !== undefined || reading.supplier || reading.day ? reading : null;
}
