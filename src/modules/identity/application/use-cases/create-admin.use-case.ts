import { Inject, Injectable } from '@nestjs/common';
import {
  ConflictDomainException,
  ValidationDomainException,
} from '../../../../shared/domain/exceptions/domain.exception';
import { Email } from '../../../../shared/domain/value-objects/email.vo';
import { CLOCK_PORT, ClockPort } from '../../../../shared/application/ports/clock.port';
import {
  ID_GENERATOR_PORT,
  IdGeneratorPort,
} from '../../../../shared/application/ports/id-generator.port';
import { Admin, AdminRole, AdminStatus } from '../../domain/entities/admin.entity';
import {
  ADMIN_REPOSITORY_PORT,
  AdminRepositoryPort,
} from '../ports/admin-repository.port';
import {
  PASSWORD_HASHER_PORT,
  PasswordHasherPort,
} from '../ports/password-hasher.port';

export interface CreateAdminInput {
  email: string;
  password: string;
  fullName: string;
  role: AdminRole;
}

export interface AdminSummaryOutput {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: Date;
}

@Injectable()
export class CreateAdminUseCase {
  constructor(
    @Inject(ADMIN_REPOSITORY_PORT)
    private readonly adminRepository: AdminRepositoryPort,
    @Inject(PASSWORD_HASHER_PORT)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(ID_GENERATOR_PORT)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(CLOCK_PORT)
    private readonly clock: ClockPort,
  ) {}

  public async execute(input: CreateAdminInput): Promise<AdminSummaryOutput> {
    if (input.password.length < 10 || input.password.length > 128) {
      throw new ValidationDomainException(
        'Admin password must be between 10 and 128 characters.',
        'INVALID_PASSWORD',
      );
    }

    const email = Email.create(input.email);
    const existing = await this.adminRepository.findByEmail(email.value);
    if (existing) {
      throw new ConflictDomainException(
        'An admin with this email already exists.',
        'ADMIN_EMAIL_ALREADY_EXISTS',
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const admin = Admin.createNew({
      id: this.idGenerator.generate(),
      email: email.value,
      fullName: input.fullName,
      passwordHash,
      role: input.role,
      now: this.clock.now(),
    });

    await this.adminRepository.save(admin);

    return {
      id: admin.id,
      email: admin.email.value,
      fullName: admin.fullName,
      role: admin.role,
      status: admin.status,
      createdAt: admin.createdAt,
    };
  }
}
