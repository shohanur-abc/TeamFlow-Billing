import { ApiProperty } from '@nestjs/swagger';
import type { MemberStatus } from '../../database/database.types';

export class MemberResponse {
    @ApiProperty({ format: 'uuid', example: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' })
    id!: string;

    @ApiProperty({ format: 'uuid', example: '11111111-1111-4111-8111-111111111111' })
    organizationId!: string;

    @ApiProperty({ example: 'Ada Lovelace' })
    name!: string;

    @ApiProperty({ format: 'email', example: 'ada@acme.test' })
    email!: string;

    @ApiProperty({ enum: ['active', 'inactive'], example: 'active' })
    status!: MemberStatus;
}

export class CreateMemberResponse extends MemberResponse {}
export class UpdateMemberStatusResponse extends MemberResponse {}
