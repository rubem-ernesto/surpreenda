import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { CreateAdminUseCase } from '../modules/identity/application/use-cases/create-admin.use-case';
import { AdminRole } from '../modules/identity/domain/entities/admin.entity';
import { ConflictDomainException } from '../shared/domain/exceptions/domain.exception';

async function bootstrapAdmin(): Promise<void> {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();
  const fullName = process.env.BOOTSTRAP_ADMIN_NAME?.trim() || 'Super Admin';

  if (!email || !password) {
    throw new Error(
      'BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD must be set.',
    );
  }

  const app = await NestFactory.createApplicationContext(AppModule);
  try {
    const createAdminUseCase = app.get(CreateAdminUseCase);
    const admin = await createAdminUseCase.execute({
      email,
      password,
      fullName,
      role: AdminRole.SUPER_ADMIN,
    });
    console.log(`Bootstrap SUPER_ADMIN created: ${admin.email} (${admin.id})`);
  } catch (error) {
    if (error instanceof ConflictDomainException) {
      console.log(`Bootstrap SUPER_ADMIN already exists for ${email}.`);
    } else {
      throw error;
    }
  } finally {
    await app.close();
  }
}

void bootstrapAdmin();
