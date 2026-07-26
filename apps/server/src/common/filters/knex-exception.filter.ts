import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger, } from '@nestjs/common';
import type { Response } from 'express';
import { isPostgresErrorLike, type PostgresErrorLike, } from '../postgres-error';

const POSTGRES_STATUS: Record<string, number> = {
    '23505': HttpStatus.CONFLICT,
    '23503': HttpStatus.CONFLICT,
    '23514': HttpStatus.BAD_REQUEST,
    '22P02': HttpStatus.BAD_REQUEST,
};

function getHttpExceptionMessages(responseBody: string | object, fallback: string): string[] {
    if (typeof responseBody === 'string') return [responseBody];
    if (!('message' in responseBody)) return [fallback];
    const message = responseBody.message;
    if (Array.isArray(message)) return message.map(String);
    return [typeof message === 'string' ? message : fallback];
}

@Catch()
export class KnexExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(KnexExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost): void {
        if (exception instanceof HttpException) {
            this.writeHttpException(exception, host);
            return;
        }

        const error = isPostgresErrorLike(exception) ? exception : {};
        const status = error.code
            ? POSTGRES_STATUS[error.code] ?? HttpStatus.INTERNAL_SERVER_ERROR
            : HttpStatus.INTERNAL_SERVER_ERROR;

        if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
            this.logger.error(
                'Unhandled server exception',
                exception instanceof Error ? exception.stack : String(exception),
            );
        }

        const message = this.messageFor(error, status);
        host.switchToHttp().getResponse<Response>().status(status).json({
            success: false,
            data: null,
            message,
            errors: [message],
        });
    }

    private writeHttpException(exception: HttpException, host: ArgumentsHost): void {
        const status = exception.getStatus();
        const messages = getHttpExceptionMessages(
            exception.getResponse(),
            exception.message || 'Request failed',
        );

        host.switchToHttp().getResponse<Response>().status(status).json({
            success: false,
            data: null,
            message: messages.length > 1 ? 'Validation failed' : messages[0],
            errors: messages,
        });
    }

    private messageFor(error: PostgresErrorLike, status: number): string {
        if (error.code === '23505') return 'A unique value already exists';
        if (error.code === '23503') return 'A related record does not exist';
        if (error.code === '23514') return 'The submitted data violates a database rule';
        if (error.code === '22P02') return 'The submitted identifier is invalid';
        return status === HttpStatus.INTERNAL_SERVER_ERROR
            ? 'Internal server error'
            : error.detail ?? 'Database request failed';
    }
}
