import { ArgumentsHost, Catch, ExceptionFilter, HttpException, } from '@nestjs/common';
import type { Response } from 'express';

type FieldError = { field: string; message: string };
type ErrorResponseBody = {
    message?: string | string[];
    errors?: string[] | FieldError[];
};

function isErrorResponseBody(value: object): value is ErrorResponseBody {
    return 'message' in value || 'errors' in value;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: HttpException, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();
        const status = exception.getStatus();
        const body = exception.getResponse();
        const formatted = this.format(body, exception.message);

        response.status(status).json({
            success: false,
            data: null,
            message: formatted.message,
            errors: formatted.errors,
        });
    }

    private format(
        body: string | object,
        fallback: string,
    ): { message: string; errors: Array<string | FieldError> } {
        if (typeof body === 'string') {
            return { message: body, errors: [body] };
        }
        if (!isErrorResponseBody(body)) {
            return {
                message: fallback || 'Request failed',
                errors: [fallback || 'Request failed'],
            };
        }

        if (Array.isArray(body.errors)) {
            return {
                message:
                    typeof body.message === 'string'
                        ? body.message
                        : 'Validation failed',
                errors: body.errors,
            };
        }
        if (Array.isArray(body.message)) {
            return {
                message: 'Validation failed',
                errors: body.message,
            };
        }
        if (typeof body.message === 'string') {
            return {
                message: body.message,
                errors: [body.message],
            };
        }
        return {
            message: fallback || 'Request failed',
            errors: [fallback || 'Request failed'],
        };
    }
}
