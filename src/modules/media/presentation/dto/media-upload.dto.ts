import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import {
  ALLOWED_MEDIA_CONTENT_TYPES,
  MediaUploadPurpose,
  MediaUploadStatus,
} from '../../domain/entities/media-upload.entity';

const parseOptionalBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true' || value === true) {
    return true;
  }
  if (value === 'false' || value === false) {
    return false;
  }
  return value;
};

export class AuthorizeMediaUploadDto {
  @ApiProperty({
    enum: MediaUploadPurpose,
    example: MediaUploadPurpose.PRODUCT_IMAGE,
    description:
      'Finalidade do upload. Store owners (USER) podem usar apenas PRODUCT_IMAGE em produtos da própria loja.',
  })
  @IsEnum(MediaUploadPurpose)
  purpose!: MediaUploadPurpose;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Obrigatório quando purpose=PRODUCT_IMAGE. Proibido quando purpose=READY_GIFT_COVER.',
  })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiProperty({
    example: 'candeeiro-frontal.jpg',
    minLength: 1,
    maxLength: 255,
    description:
      'Nome original do ficheiro (sanitizado pelo backend). Aceita apenas extensões de imagem (.jpg, .jpeg, .png, .webp, .gif, .avif) compatíveis com contentType.',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  fileName!: string;

  @ApiProperty({
    enum: ALLOWED_MEDIA_CONTENT_TYPES,
    example: 'image/jpeg',
    description: 'Tipo MIME da imagem.',
  })
  @IsIn(ALLOWED_MEDIA_CONTENT_TYPES)
  contentType!: string;

  @ApiProperty({
    example: 245760,
    minimum: 1,
    description:
      'Tamanho declarado em bytes. O limite máximo é controlado pelo servidor (padrão: 10485760 bytes / 10 MB).',
  })
  @IsInt()
  @Min(1)
  sizeBytes!: number;

  @ApiPropertyOptional({
    example: 'Candeeiro LED de mesa ligado',
    maxLength: 200,
    description: 'Texto alternativo associado à imagem do produto.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  altText?: string;

  @ApiPropertyOptional({
    example: 0,
    minimum: 0,
    default: 0,
    description: 'Ordem de exibição da imagem (para imagens de produto).',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class ProductMediaUploadsQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: MediaUploadStatus,
    description: 'Filtra uploads pelo estado.',
  })
  @IsOptional()
  @IsEnum(MediaUploadStatus)
  status?: MediaUploadStatus;

  @ApiPropertyOptional({
    default: false,
    description:
      'Quando true, inclui também registos com estado DELETED. Se status=DELETED for informado, é incluído automaticamente.',
  })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  includeDeleted?: boolean;
}

export class MediaUploadAssetResponseDto {
  @ApiProperty({ example: 'https://res.cloudinary.com/demo/image/upload/v1/surpreenda/products/p/u.jpg' })
  url!: string;

  @ApiPropertyOptional({ example: 1200, nullable: true })
  width!: number | null;

  @ApiPropertyOptional({ example: 800, nullable: true })
  height!: number | null;

  @ApiPropertyOptional({ example: 'jpg', nullable: true })
  format!: string | null;
}

export class MediaUploadInstructionResponseDto {
  @ApiProperty({ enum: ['POST', 'PUT'], example: 'POST' })
  method!: 'POST' | 'PUT';

  @ApiProperty({ example: 'https://storage-provider.example/upload' })
  url!: string;

  @ApiProperty({ example: 'file' })
  fileFieldName!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    description:
      'Campos opacos exigidos pelo fornecedor de armazenamento. O frontend deve anexar todos eles ao FormData juntamente com o ficheiro em fileFieldName.',
  })
  fields!: Record<string, string>;
}

export class MediaUploadResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  productId!: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  storeId!: string | null;

  @ApiProperty({ enum: MediaUploadPurpose })
  purpose!: MediaUploadPurpose;

  @ApiProperty({ enum: MediaUploadStatus })
  status!: MediaUploadStatus;

  @ApiProperty({ example: 'candeeiro-frontal.jpg' })
  fileName!: string;

  @ApiProperty({ enum: ALLOWED_MEDIA_CONTENT_TYPES, example: 'image/jpeg' })
  contentType!: string;

  @ApiProperty({ example: 245760 })
  sizeBytes!: number;

  @ApiPropertyOptional({ example: 241012, nullable: true })
  actualSizeBytes!: number | null;

  @ApiPropertyOptional({ example: 'Candeeiro LED de mesa ligado', nullable: true })
  altText!: string | null;

  @ApiProperty({ example: 0 })
  sortOrder!: number;

  @ApiPropertyOptional({ type: MediaUploadAssetResponseDto, nullable: true })
  asset!: MediaUploadAssetResponseDto | null;

  @ApiPropertyOptional({ example: null, nullable: true })
  failureReason!: string | null;

  @ApiProperty({ format: 'date-time' })
  expiresAt!: string;

  @ApiProperty({ example: false })
  isExpired!: boolean;

  @ApiPropertyOptional({ format: 'date-time', nullable: true })
  completedAt!: string | null;

  @ApiPropertyOptional({ format: 'date-time', nullable: true })
  deletedAt!: string | null;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ format: 'date-time' })
  updatedAt!: string;
}

export class AuthorizeMediaUploadResponseDto extends MediaUploadResponseDto {
  @ApiProperty({ type: MediaUploadInstructionResponseDto })
  upload!: MediaUploadInstructionResponseDto;
}

export class PaginatedMediaUploadsResponseDto {
  @ApiProperty({ type: [MediaUploadResponseDto] })
  items!: MediaUploadResponseDto[];

  @ApiProperty({ example: 1 })
  total!: number;

  @ApiProperty({ example: 1 })
  page!: number;

  @ApiProperty({ example: 20 })
  limit!: number;

  @ApiProperty({ example: 1 })
  totalPages!: number;
}

export class DeleteMediaUploadResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: [MediaUploadStatus.DELETED], example: MediaUploadStatus.DELETED })
  status!: MediaUploadStatus.DELETED;

  @ApiProperty({ format: 'date-time' })
  deletedAt!: string;
}

export class ProcessMediaWebhookResponseDto {
  @ApiProperty({ example: true })
  received!: boolean;

  @ApiProperty({ example: true })
  processed!: boolean;

  @ApiPropertyOptional({ format: 'uuid' })
  uploadId?: string;

  @ApiPropertyOptional({ type: [String] })
  uploadIds?: string[];

  @ApiPropertyOptional({ enum: MediaUploadStatus })
  status?: MediaUploadStatus;

  @ApiPropertyOptional({ example: 'UPLOAD_NOT_FOUND' })
  reason?: string;
}
