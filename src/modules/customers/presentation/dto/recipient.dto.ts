import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateRecipientDto {
  @ApiProperty({ example: 'Ana Paula dos Santos', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ example: '+244923444555' })
  @IsString()
  @MinLength(7)
  @MaxLength(64)
  phone!: string;

  @ApiProperty({ example: 'Rua Comandante Valódia, nº 45, Apt 3', minLength: 4, maxLength: 250 })
  @IsString()
  @MinLength(4)
  @MaxLength(250)
  addressLine!: string;

  @ApiProperty({ example: 'Luanda', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  municipality!: string;

  @ApiProperty({ example: 'Luanda', minLength: 2, maxLength: 100 })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  province!: string;

  @ApiPropertyOptional({ example: 'Ligar ao chegar ao portão principal.', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryNotes?: string | null;
}

export class UpdateRecipientDto {
  @ApiPropertyOptional({ minLength: 2, maxLength: 120 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(7)
  @MaxLength(64)
  phone?: string;

  @ApiPropertyOptional({ minLength: 4, maxLength: 250 })
  @IsOptional()
  @IsString()
  @MinLength(4)
  @MaxLength(250)
  addressLine?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  municipality?: string;

  @ApiPropertyOptional({ minLength: 2, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  province?: string;

  @ApiPropertyOptional({ maxLength: 500, nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  deliveryNotes?: string | null;
}
