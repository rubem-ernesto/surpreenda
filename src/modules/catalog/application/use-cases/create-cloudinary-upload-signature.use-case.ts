import { createHash } from 'node:crypto';
import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { APP_CONFIG_PORT, AppConfigPort } from '../../../../shared/application/ports/app-config.port';

export type CatalogImageFolder = 'products' | 'ready-gifts';

@Injectable()
export class CreateCloudinaryUploadSignatureUseCase {
  constructor(@Inject(APP_CONFIG_PORT) private readonly config: AppConfigPort) {}

  public execute(folder: CatalogImageFolder) {
    const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = this.config;
    if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
      throw new ServiceUnavailableException('Cloudinary is not configured.');
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const targetFolder = `surpreenda/catalog/${folder}`;
    const parameters = `folder=${targetFolder}&timestamp=${timestamp}`;
    const signature = createHash('sha1')
      .update(`${parameters}${cloudinaryApiSecret}`)
      .digest('hex');

    return {
      cloudName: cloudinaryCloudName,
      apiKey: cloudinaryApiKey,
      timestamp,
      folder: targetFolder,
      signature,
    };
  }
}
