import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import type { MemberStatus } from '../../database/database.types';

export class UpdateMemberStatusRequest {
    @ApiProperty({ enum: ['active', 'inactive'], example: 'inactive' })
    @IsIn(['active', 'inactive'])
    status!: MemberStatus;
}
