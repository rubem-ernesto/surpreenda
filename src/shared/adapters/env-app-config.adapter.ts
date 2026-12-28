import { Injectable } from '@nestjs/common';
import { AppConfigPort } from '../application/ports/app-config.port';

@Injectable()
export class EnvAppConfigAdapter implements AppConfigPort {
  public readonly nodeEnv: string;
  public readonly port: number;
  public readonly corsOrigins: string[];
  public readonly jwtAccessSecret: string;
  public readonly jwtAccessExpiresIn: string;
  public readonly jwtRefreshSecret: string;
  public readonly jwtRefreshExpiresIn: string;
  public readonly bcryptSaltRounds: number;
  public readonly cloudinaryCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  public readonly cloudinaryApiKey = process.env.CLOUDINARY_API_KEY?.trim();
  public readonly cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  public readonly mediaWebhookUrl = process.env.MEDIA_WEBHOOK_URL?.trim() || undefined;
  public readonly mediaUploadMaxBytes: number;
  public readonly mediaUploadTtlSeconds: number;
  public readonly mediaWebhookToleranceSeconds: number;

  constructor() {
    this.nodeEnv = process.env.NODE_ENV ?? 'development';
    this.port = this.parsePositiveInt(process.env.PORT, 3000, 'PORT');
    this.corsOrigins = (process.env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    this.jwtAccessSecret = this.requireEnv('JWT_ACCESS_SECRET');
    this.jwtAccessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN ?? '15m';
    this.jwtRefreshSecret = this.requireEnv('JWT_REFRESH_SECRET');
    this.jwtRefreshExpiresIn = process.env.JWT_REFRESH_EXPIRES_IN ?? '7d';
    this.bcryptSaltRounds = this.parsePositiveInt(
      process.env.BCRYPT_SALT_ROUNDS,
      12,
      'BCRYPT_SALT_ROUNDS',
    );
    this.mediaUploadMaxBytes = this.parsePositiveInt(
      process.env.MEDIA_UPLOAD_MAX_BYTES,
      10 * 1024 * 1024,
      'MEDIA_UPLOAD_MAX_BYTES',
    );
    this.mediaUploadTtlSeconds = this.parsePositiveInt(
      process.env.MEDIA_UPLOAD_TTL_SECONDS,
      900,
      'MEDIA_UPLOAD_TTL_SECONDS',
    );
    this.mediaWebhookToleranceSeconds = this.parsePositiveInt(
      process.env.MEDIA_WEBHOOK_TOLERANCE_SECONDS,
      300,
      'MEDIA_WEBHOOK_TOLERANCE_SECONDS',
    );
  }

  private requireEnv(key: string): string {
    const value = process.env[key]?.trim();
    if (!value) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
    return value;
  }

  private parsePositiveInt(raw: string | undefined, fallback: number, name: string): number {
    if (!raw) {
      return fallback;
    }
    const parsed = Number(raw);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new Error(`Environment variable ${name} must be a positive integer.`);
    }
    return parsed;
  }
}
