import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches } from 'class-validator';

export class GenerateInvoiceRequest {
    @ApiPropertyOptional({ example: '2026-07', pattern: '^\\d{4}-\\d{2}$' })
    @IsOptional()
    @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
        message: 'targetPeriod must use YYYY-MM format',
    })
    targetPeriod?: string;
}
