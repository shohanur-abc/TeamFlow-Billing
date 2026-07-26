import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, } from '@nestjs/common';
import { ApiConflictResponse, ApiCreatedResponse, ApiNotFoundResponse, ApiOkResponse, ApiOperation, ApiTags, } from '@nestjs/swagger';
import { CreateMemberRequest } from './contracts/create-member.request';
import { CreateMemberResponse, MemberResponse, UpdateMemberStatusResponse, } from './contracts/member.response';
import { CancelSubscriptionResponse } from './contracts/organization.response';
import { UpdateMemberStatusRequest } from './contracts/update-member-status.request';
import { OrganizationsService } from './organizations.service';

@ApiTags('Organizations')
@Controller('organizations/:organizationId')
export class OrganizationsController {
    constructor(private readonly organizations: OrganizationsService) {}

    @Get('members')
    @ApiOperation({ summary: 'List organization members' })
    @ApiOkResponse({ type: MemberResponse, isArray: true })
    @ApiNotFoundResponse({ description: 'Organization not found' })
    listMembers(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
    ): Promise<MemberResponse[]> {
        return this.organizations.listMembers(organizationId);
    }

    @Post('members')
    @ApiOperation({ summary: 'Create an organization member' })
    @ApiCreatedResponse({ type: CreateMemberResponse })
    @ApiConflictResponse({ description: 'Member email already exists' })
    createMember(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Body() input: CreateMemberRequest,
    ): Promise<CreateMemberResponse> {
        return this.organizations.createMember(organizationId, input);
    }

    @Patch('members/:memberId/status')
    @ApiOperation({ summary: 'Activate or deactivate a member' })
    @ApiOkResponse({ type: UpdateMemberStatusResponse })
    updateMemberStatus(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
        @Param('memberId', ParseUUIDPipe) memberId: string,
        @Body() input: UpdateMemberStatusRequest,
    ): Promise<UpdateMemberStatusResponse> {
        return this.organizations.updateMemberStatus(
            organizationId,
            memberId,
            input,
        );
    }

    @Post('subscription/cancel')
    @ApiOperation({ summary: 'Cancel the organization subscription' })
    @ApiOkResponse({ type: CancelSubscriptionResponse })
    @ApiConflictResponse({ description: 'Subscription already canceled' })
    cancelSubscription(
        @Param('organizationId', ParseUUIDPipe) organizationId: string,
    ): Promise<CancelSubscriptionResponse> {
        return this.organizations.cancelSubscription(organizationId);
    }
}
