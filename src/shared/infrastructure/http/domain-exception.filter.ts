import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
  ConflictDomainException,
  DomainException,
  EntityNotFoundDomainException,
  ForbiddenDomainException,
  UnauthorizedDomainException,
  ValidationDomainException,
} from '../../domain/exceptions/domain.exception';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  public catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof DomainException) {
      const status = this.mapDomainStatus(exception);
      response.status(status).json({
        statusCode: status,
        error: exception.code,
        message: exception.message,
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const payload =
        typeof body === 'string'
          ? { message: body }
          : (body as Record<string, unknown>);

      response.status(status).json({
        statusCode: status,
        ...payload,
        path: request.url,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private mapDomainStatus(exception: DomainException): number {
    if (exception instanceof ValidationDomainException) {
      return HttpStatus.BAD_REQUEST;
    }
    if (exception instanceof UnauthorizedDomainException) {
      return HttpStatus.UNAUTHORIZED;
    }
    if (exception instanceof ForbiddenDomainException) {
      return HttpStatus.FORBIDDEN;
    }
    if (exception instanceof EntityNotFoundDomainException) {
      return HttpStatus.NOT_FOUND;
    }
    if (exception instanceof ConflictDomainException) {
      return HttpStatus.CONFLICT;
    }
    return HttpStatus.UNPROCESSABLE_ENTITY;
  }
}
