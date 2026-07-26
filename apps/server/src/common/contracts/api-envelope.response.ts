import { ApiProperty } from '@nestjs/swagger';

export class ApiEnvelopeResponse<TData> {
    @ApiProperty({ example: true })
    success!: true;

    data!: TData;

    @ApiProperty({ example: null, nullable: true })
    message!: string | null;

    @ApiProperty({ type: [String], example: [] })
    errors!: string[];
}

export type ApiSuccessEnvelope<TData> = {
    success: true;
    data: TData;
    message: string | null;
    errors: never[];
};
