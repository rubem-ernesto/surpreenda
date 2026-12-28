import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class AddProductToCartDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class AddReadyGiftToCartDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  readyGiftId!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  letterTemplateId?: string | null;

  @ApiPropertyOptional({ example: 'Parabéns pelo teu dia!', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  customMessage?: string | null;
}

export class CustomGiftItemInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 1, minimum: 1 })
  @IsInt()
  @Min(1)
  quantity!: number;
}

export class CreateCustomGiftAndAddToCartDto {
  @ApiPropertyOptional({ example: 'Presente da Mamã', minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string | null;

  @ApiProperty({ type: [CustomGiftItemInputDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CustomGiftItemInputDto)
  items!: CustomGiftItemInputDto[];

  @ApiPropertyOptional({ example: 1, minimum: 1, default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  letterTemplateId?: string | null;

  @ApiPropertyOptional({ example: 'Com muito carinho desde Lisboa!', maxLength: 1000 })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  customMessage?: string | null;
}

export class UpdateCartItemDto {
  @ApiPropertyOptional({ example: 2, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @IsOptional()
  @IsUUID()
  letterTemplateId?: string | null;

  @ApiPropertyOptional({ maxLength: 1000, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  customMessage?: string | null;
}

export class UpdateCustomGiftInCartDto {
  @ApiPropertyOptional({ example: 'Caixa Atualizada', minLength: 2, maxLength: 120, nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name?: string | null;

  @ApiProperty({ type: [CustomGiftItemInputDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CustomGiftItemInputDto)
  items!: CustomGiftItemInputDto[];
}
