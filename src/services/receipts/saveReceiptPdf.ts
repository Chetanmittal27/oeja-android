import { File } from "expo-file-system";
import * as Print from "expo-print";
import { savePatientFile } from "@/services/api/savePatientDownload";
import { colors } from "@/theme/colors";
import { RECEIPT_FOOTER, type ReceiptDocument } from "./receiptDocument";

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

export function saveReceiptPdf({ name, rows, note, title }: ReceiptDocument) {
  const details = rows.map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join("");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
    body{font:15px system-ui,sans-serif;color:${colors.text};margin:48px}
    h1{font-size:32px;margin:8px 0 24px}b{color:${colors.primary}}
    table{width:100%;border-collapse:collapse;text-align:left}
    th,td{padding:10px 0;border-bottom:1px solid ${colors.border};overflow-wrap:anywhere}
    th{width:45%;color:${colors.textMuted}}p{margin-top:24px}
  </style></head><body><b>Oeja SwasthSetu</b><h1>${escapeHtml(title)}</h1>
    <table>${details}</table><p>${escapeHtml(note)}</p><p>${escapeHtml(RECEIPT_FOOTER)}</p></body></html>`;

  const downloadName = name.replace(/\.pdf$/, `-${Date.now()}.pdf`);
  return savePatientFile(downloadName, "application/pdf", async () => {
    const printed = await Print.printToFileAsync({ html });
    const file = new File(printed.uri);
    try { return await file.bytes(); }
    finally { try { file.delete(); } catch { /* Reading the PDF takes precedence over cache cleanup. */ } }
  });
}
