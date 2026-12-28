import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { CryptoTokenPort } from '../application/ports/crypto-token.port';

@Injectable()
export class NodeCryptoTokenAdapter implements CryptoTokenPort {
  public generateOpaqueToken(bytes = 32): string {
    return randomBytes(bytes).toString('hex');
  }

  public hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  public constantTimeEquals(hashA: string, hashB: string): boolean {
    const bufA = Buffer.from(hashA, 'utf8');
    const bufB = Buffer.from(hashB, 'utf8');
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }
}
