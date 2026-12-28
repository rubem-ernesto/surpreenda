import { ApiProperty, ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Length,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../shared/presentation/dto/pagination-query.dto';
import { ProductStatus } from '../../domain/entities/product.entity';
import { ReadyGiftStatus } from '../../domain/entities/ready-gift.entity';

const parseOptionalBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true' || value === true) {
    return true;
  }
  if (value === 'false' || value === false) {
    return false;
  }
  return value;
};

const CATALOG_SORT_OPTIONS = ['newest', 'price_asc', 'price_desc', 'name_asc'] as const;

export class CreateCategoryDto {
  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  parentId?: string | null;

  @ApiProperty({ example: 'Chocolates', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ApiPropertyOptional({ example: 'Artisan and gourmet chocolates' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class CreateProductImageDto {
  @ApiPropertyOptional({ example: 'surpreenda/products/chocolate-box-01' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  cloudinaryPublicId?: string;

  @ApiProperty({ example: 'https://res.cloudinary.com/demo/image/upload/sample.jpg' })
  @IsUrl({ require_tld: false })
  url!: string;

  @ApiPropertyOptional({ example: 'Belgian dark chocolate box' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  altText?: string;

  @ApiPropertyOptional({ example: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class CreateProductDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  storeId!: string;

  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  categoryId!: string;

  @ApiProperty({ example: 'Belgian Chocolate Box', minLength: 2, maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name!: string;

  @ApiProperty({
    example: 'Assorted handcrafted Belgian pralines (250g).',
    minLength: 5,
    maxLength: 2000,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  description!: string;

  @ApiProperty({
    example: 1500000,
    description: 'Price in minor units (e.g. cents/cêntimos)',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  priceAmount!: number;

  @ApiPropertyOptional({ example: 'AOA', default: 'AOA' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  priceCurrency?: string;

  @ApiPropertyOptional({ enum: ProductStatus, default: ProductStatus.AVAILABLE })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isIndividuallySellable?: boolean;

  @ApiPropertyOptional({ type: [CreateProductImageDto] })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(4)
  @ValidateNested({ each: true })
  @Type(() => CreateProductImageDto)
  images?: CreateProductImageDto[];
}

export class CreateReadyGiftItemDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateReadyGiftDto {
  @ApiProperty({ example: 'Surpresa Especial', minLength: 2, maxLength: 150 })
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  name!: string;

  @ApiProperty({
    example: 'Curated gift box with chocolate, teddy bear, and ceramic mug.',
    minLength: 5,
    maxLength: 2000,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  description!: string;

  @ApiProperty({
    example: 4500000,
    description: 'Price in minor units (e.g. cents/cêntimos)',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  priceAmount!: number;

  @ApiPropertyOptional({ example: 'AOA', default: 'AOA' })
  @IsOptional()
  @IsString()
  @Length(3, 3)
  priceCurrency?: string;

  @ApiPropertyOptional({ example: 'surpreenda/ready-gifts/surpresa-especial' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  coverImagePublicId?: string;

  @ApiProperty({
    example: 'https://res.cloudinary.com/demo/image/upload/ready-gift-cover.jpg',
    description: 'Dedicated cover image representing the full ReadyGift composition',
  })
  @IsUrl({ require_tld: false })
  coverImageUrl!: string;

  @ApiPropertyOptional({ enum: ReadyGiftStatus, default: ReadyGiftStatus.DRAFT })
  @IsOptional()
  @IsEnum(ReadyGiftStatus)
  status?: ReadyGiftStatus;

  @ApiProperty({ type: [CreateReadyGiftItemDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateReadyGiftItemDto)
  items!: CreateReadyGiftItemDto[];
}

export class CreateLetterTemplateDto {
  @ApiProperty({ example: 'Carta Romântica', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  title!: string;

  @ApiProperty({ example: 'Aniversário', minLength: 2, maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  occasion!: string;

  @ApiProperty({
    example: 'Mesmo à distância, o meu carinho chega até ti em cada detalhe.',
    minLength: 5,
    maxLength: 2000,
  })
  @IsString()
  @MinLength(5)
  @MaxLength(2000)
  body!: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {
  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProductDto extends PartialType(OmitType(CreateProductDto, ['storeId'] as const)) {}

export class UpdateReadyGiftDto extends PartialType(CreateReadyGiftDto) {}

export class UpdateLetterTemplateDto extends PartialType(CreateLetterTemplateDto) {}

export class StoreCategoryQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by category name or description' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class AdminCategoryQueryDto extends StoreCategoryQueryDto {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  isActive?: boolean;
}

export class StoreProductQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional() @IsUUID()
  storeId?: string;
  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ type: Boolean, description: 'Match only the selected category' })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  exactCategory?: boolean;

  @ApiPropertyOptional({ description: 'Search by product name or description' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  isIndividuallySellable?: boolean;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: CATALOG_SORT_OPTIONS, default: 'newest' })
  @IsOptional()
  @IsIn(CATALOG_SORT_OPTIONS)
  sortBy?: (typeof CATALOG_SORT_OPTIONS)[number];
}

export class AdminProductQueryDto extends StoreProductQueryDto {
  @ApiPropertyOptional({ enum: ProductStatus })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;
}

export class StoreReadyGiftQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Search by ReadyGift name or description' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ format: 'uuid', description: 'Filter ReadyGifts containing a specific product' })
  @IsOptional()
  @IsUUID()
  productId?: string;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  minPrice?: number;

  @ApiPropertyOptional({ minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxPrice?: number;

  @ApiPropertyOptional({ enum: CATALOG_SORT_OPTIONS, default: 'newest' })
  @IsOptional()
  @IsIn(CATALOG_SORT_OPTIONS)
  sortBy?: (typeof CATALOG_SORT_OPTIONS)[number];
}

export class AdminReadyGiftQueryDto extends StoreReadyGiftQueryDto {
  @ApiPropertyOptional({ enum: ReadyGiftStatus })
  @IsOptional()
  @IsEnum(ReadyGiftStatus)
  status?: ReadyGiftStatus;
}

export class StoreLetterTemplateQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Filter by occasion (partial match)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  occasion?: string;

  @ApiPropertyOptional({ description: 'Search by title, occasion, or body' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class AdminLetterTemplateQueryDto extends StoreLetterTemplateQueryDto {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @Transform(parseOptionalBoolean)
  @IsBoolean()
  isActive?: boolean;
}
