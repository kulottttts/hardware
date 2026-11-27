import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { Role } from '../../../common/enums/role.enum';
import { AuthUser, JwtPayload } from '../../../common/interfaces/auth-user.interface';
import { Administrator } from '../../administrators/administrator.entity';
import { Customer } from '../../customers/customer.entity';
import { TokenBlacklistService } from '../token-blacklist.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly blacklist: TokenBlacklistService,
    @InjectRepository(Customer)
    private readonly customers: Repository<Customer>,
    @InjectRepository(Administrator)
    private readonly administrators: Repository<Administrator>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('JWT_SECRET', 'change-this-to-a-long-random-secret'),
      passReqToCallback: true,
    });
  }

  async validate(request: Request, payload: JwtPayload): Promise<AuthUser> {
    const token = ExtractJwt.fromAuthHeaderAsBearerToken()(request) ?? '';
    if (this.blacklist.isRevoked(token)) {
      throw new UnauthorizedException({
        message: 'Unauthorized.',
        errors: ['This token has been revoked. Please log in again.'],
      });
    }

    const userId = parseInt(payload.sub, 10);
    const exists =
      payload.role === Role.ADMIN
        ? await this.administrators.exists({ where: { adminId: userId } })
        : await this.customers.exists({ where: { customerId: userId } });
    if (!exists) {
      throw new UnauthorizedException({
        message: 'Unauthorized.',
        errors: ['The account for this token no longer exists.'],
      });
    }

    return {
      userId,
      role: payload.role,
      email: payload.email,
      token,
      exp: payload.exp ?? 0,
    };
  }
}
