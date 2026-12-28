export const CRYPTO_TOKEN_PORT = Symbol('CRYPTO_TOKEN_PORT');

export interface CryptoTokenPort {
  generateOpaqueToken(bytes?: number): string;
  hash(token: string): string;
  constantTimeEquals(hashA: string, hashB: string): boolean;
}
