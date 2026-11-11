export interface OtpRequest { phone: string; }
export interface OtpVerification { phone: string; otp: string; }
export interface AuthResult { success: boolean; message: string; }
