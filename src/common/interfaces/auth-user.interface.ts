import { Role } from '../enums/role.enum';

export interface JwtPayload {
  sub: string;
  role: Role;
  email: string;
  iat?: number;
  exp?: number;
}

export interface AuthUser {
  userId: number;
  role: Role;
  email: string;
  token: string;
  exp: number;
}
