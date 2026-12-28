import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { CatalogImageFolder } from '../../application/use-cases/create-cloudinary-upload-signature.use-case';

export class CloudinaryUploadSignatureDto {
  @ApiProperty({ enum: ['products', 'ready-gifts'], example: 'products' })
  @IsIn(['products', 'ready-gifts'])
  folder!: CatalogImageFolder;
}
