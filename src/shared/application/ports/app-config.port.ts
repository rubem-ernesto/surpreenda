export const APP_CONFIG_PORT = Symbol('APP_CONFIG_PORT');

export interface AppConfigPort {
  readonly nodeEnv: string;
  readonly port: number;
  readonly corsOrigins: string[];
  readonly jwtAccessSecret: string;
  readonly jwtAccessExpiresIn: string;
  readonly jwtRefreshSecret: string;
  readonly jwtRefreshExpiresIn: string;
  readonly bcryptSaltRounds: number;
  readonly cloudinaryCloudName?: string;
  readonly cloudinaryApiKey?: string;
  readonly cloudinaryApiSecret?: string;
  readonly mediaWebhookUrl?: string;
  readonly mediaUploadMaxBytes: number;
  readonly mediaUploadTtlSeconds: number;
  readonly mediaWebhookToleranceSeconds: number;
}
