import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../../shared/application/ports/app-config.port';
import { EmailSenderPort } from '../application/ports/email-sender.port';

@Injectable()
export class ConsoleEmailSenderAdapter implements EmailSenderPort {
  private readonly logger = new Logger(ConsoleEmailSenderAdapter.name);

  constructor(
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
  ) {}

  public async sendPasswordReset(params: {
    toEmail: string;
    fullName: string;
    token: string;
    expiresInMinutes: number;
  }): Promise<void> {
    if (this.config.nodeEnv === 'production') {
      this.logger.warn(
        `Password reset requested for ${params.toEmail}; configure an external SMTP/email adapter for production delivery.`,
      );
      return;
    }

    this.logger.log(
      `[DEV EMAIL] Password reset for ${params.toEmail} (${params.fullName}), expires in ${params.expiresInMinutes}m, token=${params.token}`,
    );
  }

  public async sendContactVerification(params: {
    channel: 'EMAIL' | 'PHONE';
    target: string;
    fullName: string;
    token: string;
    expiresInMinutes: number;
  }): Promise<void> {
    if (this.config.nodeEnv === 'production') {
      this.logger.warn(
        `Contact verification (${params.channel}) requested for ${params.target}; configure an external delivery adapter for production.`,
      );
      return;
    }

    this.logger.log(
      `[DEV ${params.channel}] Verification for ${params.target} (${params.fullName}), expires in ${params.expiresInMinutes}m, token=${params.token}`,
    );
  }
}
