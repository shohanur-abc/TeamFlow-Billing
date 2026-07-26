import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import type { MemberStatus } from '../../database/database.types';

export class CreateMemberRequest {
    @ApiProperty({ example: 'Ada Lovelace' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    name!: string;

    @ApiProperty({ example: 'ada@acme.test' })
    @IsEmail()
    @MaxLength(255)
    email!: string;

    @ApiPropertyOptional({ enum: ['active', 'inactive'], default: 'active' })
    @IsOptional()
    @IsIn(['active', 'inactive'])
    status?: MemberStatus;
}
