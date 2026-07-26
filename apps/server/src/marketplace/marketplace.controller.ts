import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags, } from '@nestjs/swagger';
import { AddonResponse, InstallAddonResponse, InstalledAddonResponse, UninstallAddonResponse, } from './contracts/addon.response';
import { InstallAddonRequest } from './contracts/install-addon.request';
import { MarketplaceService } from './marketplace.service';

@ApiTags('Marketplace')
@Controller()
export class MarketplaceController {
    constructor(private readonly marketplace: MarketplaceService) {}

    @Get('addons')
    @ApiOperation({ summary: 'List available add-ons' })
    @ApiOkResponse({ type: AddonResponse, isArray: true })
    listAddons(): Promise<AddonResponse[]> {
        return this.marketplace.listAddons();
    }

    @Get('organizations/:organizationId/addons')
    @ApiOperation({ summary: 'List installed organization add-ons' })
    @ApiOkResponse({ type: InstalledAddonResponse, isArray: true })
    listInstalledAddons(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
    ): Promise<InstalledAddonResponse[]> {
        return this.marketplace.listInstalled(organizationId);
    }

    @Post('organizations/:organizationId/addons')
    @ApiOperation({ summary: 'Install an add-on' })
    @ApiCreatedResponse({ type: InstallAddonResponse })
    @ApiConflictResponse({ description: 'Add-on already installed' })
    installAddon(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Body() input: InstallAddonRequest,
    ): Promise<InstallAddonResponse> {
        return this.marketplace.install(organizationId, input);
    }

    @Delete('organizations/:organizationId/addons/:addonId')
    @ApiOperation({ summary: 'Uninstall an add-on' })
    @ApiOkResponse({ type: UninstallAddonResponse })
    uninstallAddon(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Param('addonId', ParseUUIDPipe) addonId: string,
    ): Promise<UninstallAddonResponse> {
        return this.marketplace.uninstall(organizationId, addonId);
    }
}
