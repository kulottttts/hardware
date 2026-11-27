import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { Role } from '../../common/enums/role.enum';
import { AuthUser, JwtPayload } from '../../common/interfaces/auth-user.interface';
import { notFound } from '../../common/utils/http-errors.util';
import { Administrator } from '../administrators/administrator.entity';
import { CustomersService } from '../customers/customers.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { TokenBlacklistService } from './token-blacklist.service';

interface AccountMatch {
  id: number;
  role: Role;
  email: string;
  firstName: string;
  lastName: string;
  passwordHash: string;
  adminRole?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly customersService: CustomersService,
    @InjectRepository(Administrator)
    private readonly administrators: Repository<Administrator>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly blacklist: TokenBlacklistService,
  ) {}

  register(dto: RegisterDto) {
    return this.customersService.create(dto);
  }

  async login(dto: LoginDto) {
    const account = await this.findAccount(dto.email);
    const passwordMatches =
      account !== null && (await bcrypt.compare(dto.password, account.passwordHash));

    if (!account || !passwordMatches) {
      throw new UnauthorizedException({
        message: 'Login failed.',
        errors: ['Invalid email or password.'],
      });
    }

    const payload: JwtPayload = {
      sub: String(account.id),
      role: account.role,
      email: account.email,
    };
    const expiresIn = parseInt(this.config.get<string>('JWT_EXPIRES_IN', '3600'), 10);

    return {
      accessToken: await this.jwtService.signAsync(payload, { jwtid: randomUUID() }),
      tokenType: 'Bearer',
      expiresIn,
      user: {
        id: account.id,
        role: account.role,
        email: account.email,
        firstName: account.firstName,
        lastName: account.lastName,
        ...(account.adminRole ? { adminRole: account.adminRole } : {}),
      },
    };
  }

  async me(user: AuthUser) {
    if (user.role === Role.ADMIN) {
      const admin = await this.administrators.findOne({ where: { adminId: user.userId } });
      if (!admin) {
        throw notFound('Administrator', user.userId);
      }
      return { role: Role.ADMIN, profile: admin };
    }
    const customer = await this.customersService.findById(user.userId);
    return { role: Role.CUSTOMER, profile: customer };
  }

  logout(user: AuthUser) {
    this.blacklist.revoke(user.token, user.exp);
    return { message: 'Logged out successfully. The token has been revoked.' };
  }

  private async findAccount(email: string): Promise<AccountMatch | null> {
    const admin = await this.administrators.findOne({ where: { email } });
    if (admin) {
      return {
        id: admin.adminId,
        role: Role.ADMIN,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        passwordHash: admin.passwordHash,
        adminRole: admin.role,
      };
    }

    const customer = await this.customersService.findByEmail(email);
    if (customer) {
      return {
        id: customer.customerId,
        role: Role.CUSTOMER,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        passwordHash: customer.passwordHash,
      };
    }
    return null;
  }
}
