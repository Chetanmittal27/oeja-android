export const RECEIPT_FOOTER = "This is a system-generated receipt.";

export interface ReceiptDocument {
  title: string;
  name: string;
  rows: string[][];
  note: string;
}
