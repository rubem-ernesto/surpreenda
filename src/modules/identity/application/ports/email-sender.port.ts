export const EMAIL_SENDER_PORT = Symbol('EMAIL_SENDER_PORT');

export interface EmailSenderPort {
  sendPasswordReset(params: {
    toEmail: string;
    fullName: string;
    token: string;
    expiresInMinutes: number;
  }): Promise<void>;

  sendContactVerification(params: {
    channel: 'EMAIL' | 'PHONE';
    target: string;
    fullName: string;
    token: string;
    expiresInMinutes: number;
  }): Promise<void>;
}
