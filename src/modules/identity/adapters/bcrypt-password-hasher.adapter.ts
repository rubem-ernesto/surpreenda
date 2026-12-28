import { Inject, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import {
  APP_CONFIG_PORT,
  AppConfigPort,
} from '../../../shared/application/ports/app-config.port';
import { PasswordHasherPort } from '../application/ports/password-hasher.port';

@Injectable()
export class BcryptPasswordHasherAdapter implements PasswordHasherPort {
  constructor(
    @Inject(APP_CONFIG_PORT)
    private readonly config: AppConfigPort,
  ) {}

  public hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.config.bcryptSaltRounds);
  }

  public compare(plainText: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainText, hash);
  }
}
