"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ChevronsUpDown, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ClanAccount, ClanDashboard, ClanOwner, ClanRosterEvent } from "@/lib/types/clan";
import { linkAccount, syncRoster, unlinkAccount, type ClanActionResult } from "../_actions/clan";

/** A site user an account can be linked to. */
export type MemberOption = { discordId: string; name: string };

/** Runs a roster action, then refreshes the page so every tab shows the new state. */
function useClanAction() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (action: () => Promise<ClanActionResult>) =>
    start(async () => {
      const result = await action();
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      router.refresh();
    });
  return { pending, run };
}

export function SyncButton() {
  const { pending, run } = useClanAction();
  return (
    <Button variant="outline" disabled={pending} onClick={() => run(syncRoster)}>
      <RefreshCw className={pending ? "size-4 animate-spin" : "size-4"} />
      {pending ? "Checking…" : "Check now"}
    </Button>
  );
}

/** "deputy_owner" → "Deputy owner". */
function rankLabel(role: string) {
  const text = role.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function OwnerLink({ owner }: { owner: ClanOwner }) {
  return (
    <Link href={`/profile/${owner.discord_id}`} className="hover:underline">
      {owner.runescape_name}
    </Link>
  );
}

/** Search for a member; choosing one links the account to them straight away. */
function OwnerPicker({ account, members }: { account: ClanAccount; members: MemberOption[] }) {
  const [open, setOpen] = useState(false);
  const { pending, run } = useClanAction();
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" disabled={pending} className="w-44 justify-between">
          {pending ? "Linking…" : "Choose owner"}
          <ChevronsUpDown className="size-4 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="end">
        <Command>
          <CommandInput placeholder={`Who owns ${account.rsn}?`} />
          <CommandList>
            <CommandEmpty>No site account by that name.</CommandEmpty>
            <CommandGroup>
              {members.map((member) => (
                <CommandItem
                  key={member.discordId}
                  value={member.name}
                  onSelect={() => {
                    setOpen(false);
                    run(async () => {
                      const result = await linkAccount(account.rsn, member.discordId);
                      return result.success
                        ? { success: true, message: `${account.rsn} linked to ${member.name}.` }
                        : result;
                    });
                  }}
                >
                  {member.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function UnlinkButton({ account }: { account: ClanAccount }) {
  const { pending, run } = useClanAction();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => run(() => unlinkAccount(account.rsn))}
    >
      Unlink
    </Button>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>;
}

/** Accounts waiting for an owner: name, rank, and the picker that links them. */
function UnlinkedTable({ accounts, members }: { accounts: ClanAccount[]; members: MemberOption[] }) {
  return (
    <Table label="Unlinked accounts">
      <TableHeader>
        <TableRow>
          <TableHead>Account</TableHead>
          <TableHead>In-game rank</TableHead>
          <TableHead className="text-right">Owner</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {accounts.map((account) => (
          <TableRow key={account.id}>
            <TableCell className="font-semibold">{account.rsn}</TableCell>
            <TableCell>{rankLabel(account.role)}</TableCell>
            <TableCell>
              <div className="flex justify-end">
                <OwnerPicker account={account} members={members} />
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function describe(event: ClanRosterEvent): string {
  switch (event.type) {
    case "name_changed":
      return `${event.old_rsn} changed name to ${event.rsn}`;
    case "joined":
      return event.is_alt ? `${event.rsn} joined as an alt` : `${event.rsn} joined the clan`;
    case "left":
      return `${event.rsn} left the clan`;
    case "became_alt":
      return `${event.rsn} was given the Miner rank and now counts as an alt`;
    case "no_longer_alt":
      return `${event.rsn} lost the Miner rank and now counts as a main`;
  }
}

function EventRow({ event }: { event: ClanRosterEvent }) {
  return (
    <TableRow>
      <TableCell className="whitespace-normal">
        <div className="font-semibold">{describe(event)}</div>
        <div className="text-sm text-muted-foreground">
          {event.owner ? (
            <>
              {event.is_alt ? "Alt of " : "Site account: "}
              <OwnerLink owner={event.owner} />
            </>
          ) : event.is_alt ? (
            "Alt with no owner linked"
          ) : (
            "No site account linked"
          )}
          {event.note && <> · {event.note}</>}
        </div>
      </TableCell>
      <TableCell className="text-right text-muted-foreground" suppressHydrationWarning>
        {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
      </TableCell>
    </TableRow>
  );
}

function Everyone({ accounts, members }: { accounts: ClanAccount[]; members: MemberOption[] }) {
  const [search, setSearch] = useState("");
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return accounts;
    return accounts.filter(
      (account) =>
        account.rsn.toLowerCase().includes(term) ||
        account.owner?.runescape_name.toLowerCase().includes(term),
    );
  }, [accounts, search]);

  return (
    <div className="flex flex-col gap-4">
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by account or owner"
        className="max-w-sm"
      />
      {shown.length === 0 ? (
        <Empty>Nobody in the clan matches that.</Empty>
      ) : (
        <Table label="Clan roster">
          <TableHeader>
            <TableRow>
              <TableHead>Account</TableHead>
              <TableHead>In-game rank</TableHead>
              <TableHead>Owner</TableHead>
              <TableHead>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="font-semibold">
                  {account.rsn}
                  {account.is_alt && (
                    <Badge variant="secondary" className="ml-2">
                      Alt
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{rankLabel(account.role)}</TableCell>
                <TableCell>
                  {account.owner ? (
                    <OwnerLink owner={account.owner} />
                  ) : (
                    <span className="text-muted-foreground">Nobody</span>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    {account.owner ? (
                      <UnlinkButton account={account} />
                    ) : (
                      <OwnerPicker account={account} members={members} />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function Count({ value }: { value: number }) {
  return <Badge className="ml-2 bg-foreground text-background">{value}</Badge>;
}

export function RosterDashboard({
  dashboard,
  members,
}: {
  dashboard: ClanDashboard;
  members: MemberOption[];
}) {
  const { accounts, events, summary } = dashboard;
  const unlinkedAlts = accounts.filter((account) => account.is_alt && !account.owner);
  const unlinkedMains = accounts.filter((account) => !account.is_alt && !account.owner);
  const missing = summary.members_not_in_clan;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-lg">
        <span className="font-bold">{summary.accounts}</span> accounts in the clan:{" "}
        {summary.mains} mains and {summary.alts} alts.
      </p>

      <Tabs defaultValue="alts">
        <TabsList className="py-1 h-auto mb-4 flex flex-wrap items-center gap-2 w-fit">
          <TabsTrigger value="alts">
            Alts without an owner <Count value={unlinkedAlts.length} />
          </TabsTrigger>
          <TabsTrigger value="mains">
            Mains without a site account <Count value={unlinkedMains.length} />
          </TabsTrigger>
          <TabsTrigger value="missing">
            Members not in the clan <Count value={missing.length} />
          </TabsTrigger>
          <TabsTrigger value="changes">Recent changes</TabsTrigger>
          <TabsTrigger value="everyone">Everyone</TabsTrigger>
        </TabsList>

        <TabsContent value="alts">
          <Card>
            <CardHeader>
              <CardTitle>Alts without an owner</CardTitle>
              <CardDescription>
                Accounts with the Miner rank in game. Choose who each one belongs to; its drops
                then count for that member.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {unlinkedAlts.length === 0 ? (
                <Empty>Every alt has an owner.</Empty>
              ) : (
                <UnlinkedTable accounts={unlinkedAlts} members={members} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="mains">
          <Card>
            <CardHeader>
              <CardTitle>Mains without a site account</CardTitle>
              <CardDescription>
                In the clan in game, but no site account has this name. They link by themselves
                once the names match; if the member is on the site under another name, choose them
                here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {unlinkedMains.length === 0 ? (
                <Empty>Every main in the clan has a site account.</Empty>
              ) : (
                <UnlinkedTable accounts={unlinkedMains} members={members} />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="missing">
          <Card>
            <CardHeader>
              <CardTitle>Members not in the clan</CardTitle>
              <CardDescription>
                Members on the site with no main in the clan in game. They may have left, or be in
                the clan under a name the site doesn&apos;t know. Open a profile to remove them
                from the clan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {missing.length === 0 ? (
                <Empty>Every member on the site is in the clan in game.</Empty>
              ) : (
                <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
                  {missing.map((member) => (
                    <li key={member.discord_id}>
                      <OwnerLink owner={member} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="changes">
          <Card>
            <CardHeader>
              <CardTitle>Recent changes</CardTitle>
              <CardDescription>
                Joins, leaves and name changes, also posted to staff in Discord. Name changes are
                applied to the site account automatically; leaving changes nothing on the site.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <Empty>Nothing has changed since the roster was first pulled.</Empty>
              ) : (
                <Table label="Recent roster changes">
                  <TableBody>
                    {events.map((event) => (
                      <EventRow key={event.id} event={event} />
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="everyone">
          <Card>
            <CardHeader>
              <CardTitle>Everyone in the clan</CardTitle>
            </CardHeader>
            <CardContent>
              <Everyone accounts={accounts} members={members} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
