"use client"

import { RiAddLine, RiTeamLine } from "@remixicon/react"
import type { MemberResponse } from "@workspace/api-client"
import type { ComponentProps, Dispatch, SetStateAction } from "react"

import { useMembersBilling } from "@/hooks/use-members-billing"
import { DEMO_ORGANIZATION_ID } from "@/lib/billing"
import { BoxBadge } from "@workspace/ui/components/badge"
import { Box } from "@workspace/ui/components/box"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@workspace/ui/components/card"
import { Input } from "@workspace/ui/components/input"
import { BoxTableCell, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"
import { DashboardShell } from "@/components/dashboard-shell"

type MembersBilling = ReturnType<typeof useMembersBilling>
type FormSubmitHandler = NonNullable<ComponentProps<"form">["onSubmit"]>

export default function MembersPage() {
    const b = useMembersBilling()

    return (
        <DashboardShell
            eyebrow="Billing settings"
            title="Members"
            description="Add or update members and control who counts toward your monthly plan."
        >
            <div className="grid gap-4 lg:grid-cols-[0.7fr_1.3fr]">
                <AddMemberCard
                    createMember={b.createMember}
                    email={b.email}
                    name={b.name}
                    onEmailChange={b.setEmail}
                    onNameChange={b.setName}
                    onSubmit={b.submit}
                />
                <MembersTable memberData={b.memberData} members={b.members} updateStatus={b.updateStatus} />
            </div>
        </DashboardShell>
    )
}



function AddMemberCard({ createMember, email, name, onEmailChange, onNameChange, onSubmit }: AddMemberCardProps) {
    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle>Add member</CardTitle>
                <CardDescription>
                    The API validates the payload and enforces unique emails per organization.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <form className="space-y-4" onSubmit={onSubmit}>
                    <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5">
                        <label className="text-sm font-medium">Name</label>
                        <Input
                            value={name}
                            onChange={(event) => onNameChange(event.target.value)}
                            placeholder="Ada Lovelace"
                            required
                            maxLength={255}
                        />

                        <label className="text-sm font-medium">Email</label>
                        <Input
                            type="email"
                            value={email}
                            onChange={(event) => onEmailChange(event.target.value)}
                            placeholder="ada@acme.test"
                            required
                            maxLength={255}
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={createMember.isPending || !name.trim() || !email.trim()}
                    >
                        <RiAddLine /> {createMember.isPending ? "Adding..." : "Add active member"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    )
}

function MembersTable({ memberData, members, updateStatus }: MembersTableProps) {
    return (
        <section>
            <div className="mb-3 flex items-center gap-2">
                <RiTeamLine className="size-5 text-primary" />
                <h2 className="text-lg font-semibold">Organization members</h2>
            </div>
            <Box
                query={members}
                emptyTitle="No members"
                emptyDescription="Add the organization's first member using the form."
                errorMessage="Could not load members."
            >
                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Email</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {memberData.map((member) => (
                                    <MemberRow
                                        key={member.id}
                                        member={member}
                                        members={members}
                                        updateStatus={updateStatus}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </Box>
        </section>
    )
}

function MemberRow({ member, members, updateStatus }: MemberRowProps) {
    const nextStatus = member.status === "active" ? "inactive" : "active"

    return (
        <TableRow className={cn("transition-colors", member.status === "inactive" && "bg-muted/50")}>
            <TableCell>
                <BoxBadge variant={member.status === "active" ? "default" : "secondary"}>{member.status}</BoxBadge>
            </TableCell>

            <BoxTableCell className={`font-medium ${text[member.status]}`}>{member.name}</BoxTableCell>

            <BoxTableCell className={text[member.status]}>{member.email}</BoxTableCell>

            <TableCell className="text-right">
                <Button
                    variant={member.status === "active" ? "outline" : "default"}
                    size="sm"
                    disabled={members.isPlaceholderData || updateStatus.isPending}
                    onClick={() =>
                        updateStatus.mutate({
                            organizationId: DEMO_ORGANIZATION_ID,
                            memberId: member.id,
                            data: {
                                status: nextStatus,
                            },
                        })
                    }
                >
                    Mark {nextStatus}
                </Button>
            </TableCell>
        </TableRow>
    )
}

const text = {
    active: "",
    inactive: "text-muted-foreground",
} as const

// ------------ types ------------
type AddMemberCardProps = Pick<MembersBilling, "createMember"> & {
    email: string
    name: string
    onEmailChange: Dispatch<SetStateAction<string>>
    onNameChange: Dispatch<SetStateAction<string>>
    onSubmit: FormSubmitHandler
}

type MembersTableProps = Pick<MembersBilling, "members" | "updateStatus"> & {
    memberData: MemberResponse[]
}

type MemberRowProps = Pick<MembersBilling, "members" | "updateStatus"> & {
    member: MemberResponse
}
