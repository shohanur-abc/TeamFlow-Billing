import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class InstallAddonRequest {
    @ApiProperty({ format: 'uuid', example: '33333333-3333-4333-8333-333333333333' })
    @IsUUID()
    addonId!: string;
}
