import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

export class CreateCreditUsageRequest {
    @ApiProperty({ example: 500, minimum: 1 })
    @IsInt()
    @Min(1)
    amount!: number;

    @ApiProperty({ example: 'ai-summary' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    source!: string;

    @ApiProperty({ example: 'usage-123' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    referenceId!: string;
}
