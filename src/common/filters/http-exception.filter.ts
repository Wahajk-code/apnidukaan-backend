import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { PinoLogger } from 'nestjs-pino';

export interface ApiErrorShape {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
}

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  constructor(private readonly logger: PinoLogger) {
    this.logger.setContext(HttpExceptionFilter.name);
  }

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    const body: ApiErrorShape = isHttpException
      ? this.normalizeHttpException(exception)
      : {
          statusCode,
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred',
        };

    if (statusCode >= 500) {
      this.logger.error({ err: exception }, 'Unhandled exception');
    } else {
      this.logger.warn({ err: exception }, 'Request failed');
    }

    response.status(statusCode).json(body);
  }

  private normalizeHttpException(exception: HttpException): ApiErrorShape {
    const statusCode = exception.getStatus();
    const res = exception.getResponse();

    if (typeof res === 'string') {
      return { statusCode, code: exception.name, message: res };
    }

    const resObj = res as Record<string, unknown>;
    const message = Array.isArray(resObj.message)
      ? (resObj.message as string[]).join('; ')
      : ((resObj.message as string) ?? exception.message);

    return {
      statusCode,
      code: (resObj.code as string) ?? exception.name,
      message,
      details: Array.isArray(resObj.message) ? resObj.message : undefined,
    };
  }
}
