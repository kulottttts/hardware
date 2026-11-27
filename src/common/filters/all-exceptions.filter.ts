import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface ResolvedError {
  statusCode: number;
  message: string;
  errors: string[];
}

interface MysqlDriverError {
  code?: string;
  errno?: number;
  sqlMessage?: string;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const { statusCode, message, errors } = this.resolve(exception);

    response.status(statusCode).json({
      success: false,
      statusCode,
      message,
      errors,
      timestamp: new Date().toISOString(),
    });
  }

  private resolve(exception: unknown): ResolvedError {
    if (exception instanceof HttpException) {
      return this.fromHttpException(exception);
    }

    if (exception instanceof QueryFailedError) {
      const resolved = this.fromQueryError(exception);
      if (resolved) {
        return resolved;
      }
    }

    this.logger.error(exception instanceof Error ? exception.stack : exception);
    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error.',
      errors: ['An unexpected error occurred. Please try again later.'],
    };
  }

  private fromHttpException(exception: HttpException): ResolvedError {
    const statusCode = exception.getStatus();
    const body = exception.getResponse();

    if (typeof body === 'string') {
      return { statusCode, message: body, errors: [body] };
    }

    const payload = body as Record<string, unknown>;

    if (Array.isArray(payload.message)) {
      return {
        statusCode,
        message: 'Validation failed.',
        errors: payload.message.map(String),
      };
    }

    const message =
      typeof payload.message === 'string' ? payload.message : exception.message;
    const errors = Array.isArray(payload.errors)
      ? payload.errors.map(String)
      : [message];

    return { statusCode, message, errors };
  }

  private fromQueryError(exception: QueryFailedError): ResolvedError | null {
    const driverError = (exception as QueryFailedError & {
      driverError?: MysqlDriverError;
    }).driverError;
    const detail = driverError?.sqlMessage ?? exception.message;

    switch (driverError?.code) {
      case 'ER_DUP_ENTRY':
        return {
          statusCode: HttpStatus.CONFLICT,
          message: 'Duplicate entry.',
          errors: [detail],
        };
      case 'ER_ROW_IS_REFERENCED':
      case 'ER_ROW_IS_REFERENCED_2':
        return {
          statusCode: HttpStatus.CONFLICT,
          message: 'Record is still referenced by other records.',
          errors: [detail],
        };
      case 'ER_NO_REFERENCED_ROW':
      case 'ER_NO_REFERENCED_ROW_2':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Referenced record does not exist.',
          errors: [detail],
        };
      case 'ER_CHECK_CONSTRAINT_VIOLATED':
      case 'ER_CONSTRAINT_FAILED':
        return {
          statusCode: HttpStatus.BAD_REQUEST,
          message: 'Database constraint violated.',
          errors: [detail],
        };
      default:
        return null;
    }
  }
}
