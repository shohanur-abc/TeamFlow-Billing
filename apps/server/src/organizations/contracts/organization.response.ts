import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { SubscriptionStatus } from '../../database/database.types';

export class OrganizationResponse {
    @ApiProperty({ format: 'uuid', example: '11111111-1111-4111-8111-111111111111' })
    id!: string;

    @ApiProperty({ example: 'Acme Inc.' })
    name!: string;

    @ApiProperty({ format: 'email', example: 'billing@acme.test' })
    billingEmail!: string;

    @ApiProperty({ enum: ['active', 'canceled'], example: 'active' })
    subscriptionStatus!: SubscriptionStatus;

    @ApiPropertyOptional({ format: 'date-time', nullable: true, example: null })
    canceledAt!: string | null;
}

export class CancelSubscriptionResponse extends OrganizationResponse {}
