"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useState } from "react";
import Link from "next/link";
import {
  BelowRequirements,
  submitClanApplication,
} from "../_actions/submitClanApplication";
import { toast } from "sonner";

// Same env var as the home page CTA; without it the message still shows, minus the button.
const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

const formSchema = z.object({
  runescapeName: z
    .string()
    .min(1, "Username is required")
    .max(20, "Maximum 20 characters"),
  referral: z.string().max(100, "Maximum 100 characters"),
  reason: z.string().max(1000, "Maximum 1000 characters"),
  goals: z.string().max(1000, "Maximum 1000 characters"),
});

type FormData = z.infer<typeof formSchema>;
export default function StabilityClanForm() {
  const [applied, setApplied] = useState(false);
  const [belowRequirements, setBelowRequirements] =
    useState<BelowRequirements | null>(null);

  if (belowRequirements) {
    return (
      <BelowRequirementsMessage
        result={belowRequirements}
        onRetry={() => setBelowRequirements(null)}
      />
    );
  }
  return applied ? (
    <AppliedMessage />
  ) : (
    <ClanForm
      setApplied={setApplied}
      setBelowRequirements={setBelowRequirements}
    />
  );
}

function ClanForm({
  setApplied,
  setBelowRequirements,
}: {
  setApplied: (applied: boolean) => void;
  setBelowRequirements: (result: BelowRequirements) => void;
}): React.ReactElement {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
  });

  const [notInDiscord, setNotInDiscord] = useState(false);

  const onSubmit = async (data: FormData) => {
    setNotInDiscord(false);
    const result = await submitClanApplication(data);
    if (result.success && result.belowRequirements) {
      setBelowRequirements(result.belowRequirements);
    } else if (result.success) {
      setApplied(true);
    } else if ("notInDiscord" in result) {
      setNotInDiscord(true);
    } else {
      toast.error(
        result.error ??
          "Something went wrong submitting your application. Please try again.",
        {
          duration: 10000,
        }
      );
    }
  };
  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-8 mt-8"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="username">What is your OSRS username?</Label>
        <Input
          id="username"
          {...register("runescapeName")}
          placeholder="Zezima"
          className="bg-background"
        />
        {errors.runescapeName && (
          <p className="text-sm text-red-500">{errors.runescapeName.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="referral">How did you hear about us?</Label>
        <Textarea
          id="referral"
          className="bg-background"
          {...register("referral")}
          placeholder="Reddit/OSRS discord/Word of Mouth"
          maxLength={100}
        />
        {errors.referral && (
          <p className="text-sm text-red-500">{errors.referral.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="whyJoin">Why do you want to join?</Label>
        <Textarea
          id="whyJoin"
          className="bg-background"
          {...register("reason")}
          placeholder="I want to learn to PvM"
          maxLength={1000}
        />
        {errors.reason && (
          <p className="text-sm text-red-500">{errors.reason.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="goals">What are your in-game goals?</Label>
        <Textarea
          id="goals"
          className="bg-background"
          {...register("goals")}
          placeholder="Maxing my account/Making 10b gp"
          maxLength={1000}
        />
        {errors.goals && (
          <p className="text-sm text-red-500">{errors.goals.message}</p>
        )}
      </div>

      {notInDiscord && <JoinDiscordMessage />}

      <Button
        type="submit"
        className="w-24 ml-auto bg-stability text-white hover:bg-stability/90"
      >
        Submit
      </Button>
    </form>
  );
}

function JoinDiscordMessage(): React.ReactElement {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-md border border-red-500/50 bg-red-500/10 p-4"
    >
      <p className="font-bold">You gotta join the Discord first!</p>
      <p className="text-sm text-muted-foreground">
        Applications are reviewed in our Discord server, so you need to be in it
        before you can apply. Join with the same Discord account you signed in
        with, then hit Submit again.
      </p>
      {DISCORD_INVITE && (
        <Button
          className="w-fit bg-stability text-white hover:bg-stability/90"
          asChild
        >
          <a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">
            Join the Discord
          </a>
        </Button>
      )}
    </div>
  );
}

function BelowRequirementsMessage({
  result,
  onRetry,
}: {
  result: BelowRequirements;
  onRetry: () => void;
}): React.ReactElement {
  return (
    <div className="flex flex-col gap-4 mt-8">
      <p className="text-lg">
        Unfortunately you don&apos;t meet the minimum requirements to join the
        clan. Our current minimum requirements are{" "}
        <span className="font-bold">
          {result.minimumTotalLevel} total level
        </span>{" "}
        and{" "}
        <span className="font-bold">
          {result.minimumCombatLevel} combat
        </span>
        .
      </p>
      {result.totalLevel !== null && result.combatLevel !== null && (
        <p className="text-muted-foreground">
          The hiscores show {result.runescapeName} at {result.totalLevel} total
          level and {result.combatLevel} combat.
        </p>
      )}
      <p className="text-muted-foreground">
        Feel free to keep using the resources in the Discord and guest in the
        clan chat, and apply again once you meet the requirements.
      </p>
      <div className="flex items-center gap-2 ml-auto">
        <Button variant="outline" onClick={onRetry}>
          Wrong username? Try again
        </Button>
        <Button
          className="px-4 bg-stability text-white hover:bg-stability/90"
          asChild
        >
          <Link href="/">Continue</Link>
        </Button>
      </div>
    </div>
  );
}

function AppliedMessage(): React.ReactElement {
  return (
    <div className="flex flex-col">
      <p className="mt-8 text-lg">
        Thank you for applying to Stability! While your application is being
        reviewed, feel free to explore our website!
      </p>
      <Button
        className="px-4 bg-stability text-white w-fit ml-auto hover:bg-stability/90"
        asChild
      >
        <Link href="/">Continue</Link>
      </Button>
    </div>
  );
}
