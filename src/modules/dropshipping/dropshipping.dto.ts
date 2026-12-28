import { ApiPropertyOptional } from '@nestjs/swagger';
import { FulfillmentStatus } from '@prisma/client';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, IsUrl, IsUUID, Length, Max, MaxLength, Min } from 'class-validator';

export class CreateStoreDto {
  @IsString() @Length(2, 150) name!: string;
  @IsOptional() @IsString() @MaxLength(300) contact?: string;
}

export class AdminCreateStoreDto extends CreateStoreDto {
  @IsOptional() @IsUUID() ownerUserId?: string;
}

export class UpdateStoreDto {
  @IsOptional() @IsUUID() ownerUserId?: string | null;
  @IsOptional() @IsString() @Length(2, 150) name?: string;
  @IsOptional() @IsString() @MaxLength(300) contact?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class SupplierOfferDto {
  @IsString() @Length(1, 100) supplierSku!: string;
  @IsInt() @Min(0) costAmount!: number;
  @IsString() @Length(3, 3) currency!: string;
  @IsInt() @Min(0) @Max(365) handlingDays!: number;
  @IsInt() @Min(0) @Max(365) shippingMinDays!: number;
  @IsInt() @Min(0) @Max(365) shippingMaxDays!: number;
}

export class UpdateFulfillmentDto {
  @IsEnum(FulfillmentStatus) status!: FulfillmentStatus;
  @IsOptional() @IsString() @MaxLength(150) supplierOrderRef?: string;
  @IsOptional() @IsString() @MaxLength(150) trackingCode?: string;
  @IsOptional() @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(1000) trackingUrl?: string;
}

export class FulfillmentQueryDto {
  @ApiPropertyOptional({ enum: FulfillmentStatus })
  @IsOptional() @IsEnum(FulfillmentStatus) status?: FulfillmentStatus;
}

export class TransferProductDto {
  @IsUUID() storeId!: string;
}
