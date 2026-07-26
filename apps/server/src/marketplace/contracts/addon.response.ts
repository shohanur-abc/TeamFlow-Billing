import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class AddonResponse {
    @ApiProperty({ format: 'uuid' })
    id!: string;

    @ApiProperty({ example: 'advanced-retention' })
    slug!: string;

    @ApiProperty({ example: 'Advanced Retention' })
    name!: string;

    @ApiProperty({ example: 'Extended message retention and export tools.' })
    description!: string;

    @ApiProperty({ example: 15 })
    monthlyPrice!: number;

    @ApiProperty({ example: true })
    isActive!: boolean;
}

export class InstalledAddonResponse extends AddonResponse {
    @ApiProperty({ format: 'date-time' })
    installedAt!: string;
}

export class InstallAddonResponse extends InstalledAddonResponse {}

export class UninstallAddonResponse {
    @ApiProperty({ example: true })
    removed!: boolean;

    @ApiPropertyOptional({ example: '33333333-3333-4333-8333-333333333333' })
    addonId!: string;
}
