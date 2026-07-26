import { CallHandler, ExecutionContext, Injectable, NestInterceptor, } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { ApiSuccessEnvelope } from '../contracts/api-envelope.response';

@Injectable()
export class ResponseEnvelopeInterceptor<TData>
    implements NestInterceptor<TData, ApiSuccessEnvelope<TData>>
{
    intercept(
        _context: ExecutionContext,
        next: CallHandler<TData>,
    ): Observable<ApiSuccessEnvelope<TData>> {
        return next.handle().pipe(
            map((data) => ({
                success: true,
                data,
                message: null,
                errors: [],
            })),
        );
    }
}
