import { Injectable } from '@nestjs/common';

@Injectable()
export class TokenBlacklistService {
  private readonly revoked = new Map<string, number>();

  revoke(token: string, expiresAtSeconds: number): void {
    this.purgeExpired();
    this.revoked.set(token, expiresAtSeconds);
  }

  isRevoked(token: string): boolean {
    const expiresAt = this.revoked.get(token);
    if (expiresAt === undefined) {
      return false;
    }
    if (expiresAt * 1000 < Date.now()) {
      this.revoked.delete(token);
      return false;
    }
    return true;
  }

  private purgeExpired(): void {
    const now = Date.now();
    for (const [token, expiresAt] of this.revoked) {
      if (expiresAt * 1000 < now) {
        this.revoked.delete(token);
      }
    }
  }
}
