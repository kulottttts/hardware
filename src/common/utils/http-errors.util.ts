import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '../enums/role.enum';
import { AuthUser } from '../interfaces/auth-user.interface';

export function notFound(resource: string, id: number): NotFoundException {
  return new NotFoundException({
    message: `${resource} not found.`,
    errors: [`No ${resource.toLowerCase()} exists with ID ${id}.`],
  });
}

export function conflict(message: string, detail?: string): ConflictException {
  return new ConflictException({ message, errors: [detail ?? message] });
}

export function forbidden(message: string, detail?: string): ForbiddenException {
  return new ForbiddenException({ message, errors: [detail ?? message] });
}

export function assertOwnerOrAdmin(
  user: AuthUser,
  ownerId: number,
  message: string,
): void {
  if (user.role === Role.ADMIN) {
    return;
  }
  if (user.userId !== ownerId) {
    throw forbidden(message);
  }
}
