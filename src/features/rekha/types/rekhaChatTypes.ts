export type RekhaChatMode = "waiting" | "active" | "read_only";
export type RekhaQrAction = "approve" | "reject" | "flag_fake_qr";
export type RekhaChatFilePart = "attachment" | "qr" | "receipt";

export interface RekhaChatMessage {
  _id: string;
  senderUser: string;
  senderName: string;
  senderRole: "Patient" | "Helper" | "Admin" | "System";
  messageType: "text" | "slip" | "report" | "receipt" | "qr_payment_request" | "system";
  text: string;
  createdAt: string;
  hasAttachment: boolean;
  attachmentName?: string;
  attachmentMimeType?: string;
  qrPayment?: {
    payeeName: string;
    payeeVpa?: string;
    purpose: string;
    amountPaise: number;
    status: "pending_approval" | "approved_paid" | "rejected" | "flagged_fake_qr";
    canApprove: boolean;
    hasImage: boolean;
    hasReceipt: boolean;
  };
}

export interface RekhaChatPage {
  mode: RekhaChatMode;
  visitStatus: string;
  messages: RekhaChatMessage[];
  unreadCount: number;
  unreadMessageIds: string[];
  pendingQrCount: number;
  nextCursor: string | null;
}

export interface RekhaChatFile { uri: string; name: string; mimeType?: string; size?: number }
export interface RekhaOutgoingMessage { key: string; text: string; attachment?: RekhaChatFile }
