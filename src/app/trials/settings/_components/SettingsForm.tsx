"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  DiscordChannel,
  DiscordRole,
  TrialSettings,
  TrialSettingsPage,
} from "@/lib/types/trials";
import { saveTrialSettings } from "../../_actions/trials";

const DAY_FIELDS: { name: keyof TrialSettings & `${string}_days`; label: string; help: string }[] = [
  { name: "trial_days", label: "Trial length", help: "Days a trial runs from when the application is accepted. Applies to trials started after you save." },
  { name: "unclaimed_days", label: "Nobody has picked it up", help: "Days before the Trial Board role is pinged about a trial nobody has picked up." },
  { name: "quiet_days", label: "Quiet channel", help: "Days of silence in a trial channel before a nudge is posted there." },
  { name: "vouch_days", label: "No vouches yet", help: "Days into a trial before a reminder that nobody has vouched." },
  { name: "closing_days", label: "Ending soon", help: "Days before the end of a trial that the last call is posted." },
];

/** Splits "123, 456 789" into IDs, for when the bot can't supply names to pick from. */
function parseIds(text: string): string[] {
  return text.split(/[\s,]+/).filter(Boolean);
}

function ChannelField({
  id,
  label,
  help,
  value,
  channels,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  value: string;
  channels: DiscordChannel[] | null;
  onChange: (value: string) => void;
}) {
  // A saved channel that has since been deleted still needs to show as the current choice.
  const missing = channels && value && !channels.some((channel) => channel.id === value);
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      {channels ? (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full sm:w-96">
            <SelectValue placeholder="Choose a channel" />
          </SelectTrigger>
          <SelectContent>
            {missing && <SelectItem value={value}>Unknown channel ({value})</SelectItem>}
            {channels.map((channel) => (
              <SelectItem key={channel.id} value={channel.id}>
                #{channel.name}
                {channel.category ? ` · ${channel.category}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          className="w-full sm:w-96"
          inputMode="numeric"
          placeholder="Discord channel ID"
          value={value}
          onChange={(e) => onChange(e.target.value.trim())}
        />
      )}
      <span className="text-sm text-muted-foreground">{help}</span>
    </div>
  );
}

function RolesField({
  id,
  label,
  help,
  value,
  roles,
  onChange,
}: {
  id: string;
  label: string;
  help: string;
  value: string[];
  roles: DiscordRole[] | null;
  onChange: (value: string[]) => void;
}) {
  const missing = roles ? value.filter((role) => !roles.some((known) => known.id === role)) : [];
  const toggle = (role: string, on: boolean) =>
    onChange(on ? [...value, role] : value.filter((other) => other !== role));
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={roles ? undefined : id}>{label}</Label>
      {roles ? (
        <div className="flex flex-col gap-1 max-h-56 overflow-y-auto rounded-md border border-input p-3 w-full sm:w-96">
          {[...missing.map((role) => ({ id: role, name: `Unknown role (${role})` })), ...roles].map(
            (role) => (
              <label key={role.id} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={value.includes(role.id)}
                  onChange={(e) => toggle(role.id, e.target.checked)}
                />
                {role.name}
              </label>
            ),
          )}
        </div>
      ) : (
        <Input
          id={id}
          className="w-full sm:w-96"
          placeholder="Discord role IDs, separated by commas"
          defaultValue={value.join(", ")}
          onChange={(e) => onChange(parseIds(e.target.value))}
        />
      )}
      <span className="text-sm text-muted-foreground">{help}</span>
    </div>
  );
}

export function SettingsForm({ page }: { page: TrialSettingsPage }) {
  const router = useRouter();
  const [settings, setSettings] = useState<TrialSettings>(page.settings);
  const [pending, start] = useTransition();
  const set = <K extends keyof TrialSettings>(name: K, value: TrialSettings[K]) =>
    setSettings((current) => ({ ...current, [name]: value }));

  const save = () =>
    start(async () => {
      const result = await saveTrialSettings(settings);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Saved. The bot picks this up within a minute.");
      router.refresh();
    });

  const picking = page.channels !== null && page.roles !== null;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Discord channels and roles</CardTitle>
          <CardDescription>
            {picking
              ? "Both channels must be private: hidden from @everyone and from any role not chosen here. If one isn't, the bot holds its messages and the Trials page says why."
              : "The bot couldn't be reached for a list of names, so enter Discord IDs (right-click a channel or role in Discord with Developer Mode on, then Copy ID)."}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <ChannelField
            id="queue-channel"
            label="Trial Board channel"
            help="Where each trial's card is posted and the Trial Board is pinged. Visible to staff and the Trial Board."
            value={settings.queue_channel_id}
            channels={page.channels}
            onChange={(value) => set("queue_channel_id", value)}
          />
          <ChannelField
            id="staff-channel"
            label="Staff channel"
            help="Where vouches and trials needing a decision are posted. Visible to staff only."
            value={settings.staff_channel_id}
            channels={page.channels}
            onChange={(value) => set("staff_channel_id", value)}
          />
          <RolesField
            id="board-roles"
            label="Trial Board roles"
            help="Anyone holding one of these is on the Trial Board. Add or remove people by changing the role in Discord."
            value={settings.volunteer_role_ids}
            roles={page.roles}
            onChange={(value) => set("volunteer_role_ids", value)}
          />
          <RolesField
            id="staff-roles"
            label="Staff roles"
            help="Who may see the staff channel and use the staff /trial commands in Discord. A role can't be both staff and Trial Board."
            value={settings.staff_role_ids}
            roles={page.roles}
            onChange={(value) => set("staff_role_ids", value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Timings</CardTitle>
          <CardDescription>All in days, from 1 to 60.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {DAY_FIELDS.map((field) => (
            <div key={field.name} className="flex flex-col gap-1">
              <Label htmlFor={field.name}>{field.label}</Label>
              <Input
                id={field.name}
                type="number"
                min={1}
                max={60}
                className="w-24"
                value={Number.isNaN(settings[field.name]) ? "" : settings[field.name]}
                onChange={(e) => set(field.name, e.target.valueAsNumber)}
              />
              <span className="text-sm text-muted-foreground">{field.help}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Button className="w-fit" disabled={pending} onClick={save}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </div>
  );
}
