import { savePatientFile } from "@/services/api/savePatientDownload";
import { colors } from "@/theme/colors";
import { RECEIPT_FOOTER, type ReceiptDocument } from "./receiptDocument";

// Use browser fonts to render names and currency symbols, then embed the result on one PDF page.
async function renderReceipt({ title, rows, note }: ReceiptDocument) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Receipt renderer unavailable");
  const margin = 72;
  const valueX = 500;
  const valueWidth = canvas.width - valueX - margin;
  const valueFont = "36px system-ui, sans-serif";
  context.font = valueFont;
  const details = rows.map(([label, value]) => {
    const lines: string[] = [];
    let line = "";
    for (const word of value.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (line && context.measureText(candidate).width > valueWidth) {
        lines.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    lines.push(line);
    return { label, lines };
  });

  canvas.height = 318 + details.reduce((height, { lines }) => height + lines.length * 48 + 20, 0);
  context.fillStyle = colors.white;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = colors.primary;
  context.font = "bold 34px system-ui, sans-serif";
  context.fillText("Oeja SwasthSetu", margin, 100);
  context.fillStyle = colors.text;
  context.font = "bold 52px system-ui, sans-serif";
  context.fillText(title, margin, 168, canvas.width - 2 * margin);
  let y = 244;
  for (const { label, lines } of details) {
    context.fillStyle = colors.textMuted;
    context.font = "bold 29px system-ui, sans-serif";
    context.fillText(label, margin, y, valueX - margin - 20);
    context.fillStyle = colors.text;
    context.font = valueFont;
    for (const line of lines) {
      context.fillText(line, valueX, y, valueWidth);
      y += 48;
    }
    context.fillStyle = colors.border;
    context.fillRect(margin, y - 29, canvas.width - 2 * margin, 2);
    y += 20;
  }
  context.fillStyle = colors.textMuted;
  context.font = "29px system-ui, sans-serif";
  context.fillText(note, margin, y, canvas.width - 2 * margin);
  context.fillText(RECEIPT_FOOTER, margin, y + 38, canvas.width - 2 * margin);

  const image = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Receipt image unavailable"));
    }, "image/jpeg", 0.95);
  });
  return { bytes: new Uint8Array(await image.arrayBuffer()), width: canvas.width, height: canvas.height };
}

async function createPdf(receipt: ReceiptDocument): Promise<Uint8Array<ArrayBuffer>> {
  const image = await renderReceipt(receipt);
  const pageWidth = 595;
  const pageHeight = 842;
  const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const paint = `q ${width.toFixed(2)} 0 0 ${height.toFixed(2)} ${((pageWidth - width) / 2).toFixed(2)} ${(pageHeight - height).toFixed(2)} cm /Receipt Do Q`;
  const encoder = new TextEncoder();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  const offsets: number[] = [];
  let length = 0;
  const append = (value: string | Uint8Array<ArrayBuffer>) => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = (dictionary: string, stream?: Uint8Array<ArrayBuffer>) => {
    offsets.push(length);
    append(`${offsets.length} 0 obj\n${dictionary}`);
    if (stream) {
      append("\nstream\n");
      append(stream);
      append("\nendstream");
    }
    append("\nendobj\n");
  };

  append("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Receipt 4 0 R >> >> /Contents 5 0 R >>`);
  object(`<< /Type /XObject /Subtype /Image /Width ${image.width} /Height ${image.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.bytes.length} >>`, image.bytes);
  object(`<< /Length ${paint.length} >>`, encoder.encode(paint));
  const xref = length;
  append(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`);
  for (const offset of offsets) append(`${String(offset).padStart(10, "0")} 00000 n \n`);
  append(`trailer\n<< /Root 1 0 R /Size ${offsets.length + 1} >>\nstartxref\n${xref}\n%%EOF\n`);

  const pdf = new Uint8Array(length);
  let position = 0;
  for (const part of parts) {
    pdf.set(part, position);
    position += part.length;
  }
  return pdf;
}

export function saveReceiptPdf(receipt: ReceiptDocument) {
  return savePatientFile(receipt.name, "application/pdf", () => createPdf(receipt));
}
