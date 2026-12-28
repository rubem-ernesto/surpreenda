import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { AdminRole, AdminStatus } from '../../domain/entities/admin.entity';

export class LoginAdminDto {
  @ApiProperty({ example: 'admin@surpreenda.ao' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'AdminStrongPass123!' })
  @IsString()
  @MinLength(1)
  password!: string;
}

export class SetupInitialAdminDto {
  @ApiProperty({ example: 'admin@surpreenda.ao' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'AdminStrongPass123!', minLength: 10, maxLength: 128 })
  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'Super Admin', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;
}

export class CreateAdminDto {
  @ApiProperty({ example: 'operator@surpreenda.ao' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'AdminStrongPass123!', minLength: 10, maxLength: 128 })
  @IsString()
  @MinLength(10)
  @MaxLength(128)
  password!: string;

  @ApiProperty({ example: 'João Mendes', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName!: string;

  @ApiProperty({ enum: AdminRole, example: AdminRole.OPERATOR })
  @IsEnum(AdminRole)
  role!: AdminRole;
}

export class UpdateAdminDto {
  @ApiPropertyOptional({ enum: AdminRole })
  @IsOptional()
  @IsEnum(AdminRole)
  role?: AdminRole;

  @ApiPropertyOptional({ enum: AdminStatus })
  @IsOptional()
  @IsEnum(AdminStatus)
  status?: AdminStatus;
}
