import { auth } from "@/auth";
import { getStoredUser } from "@/lib/db/user";
import { User } from "@/lib/types";
import { viewAsUserId } from "@/lib/dev/viewAs";

export async function getAuthUser(): Promise<User | null> {
  // Local development can stand in for Discord sign-in; see lib/dev/viewAs.
  const viewAs = await viewAsUserId();
  const session = viewAs
    ? {
        user: {
          id: viewAs,
          name: "Local developer",
          image: "https://cdn.discordapp.com/embed/avatars/0.png",
          inStabilityDiscord: true,
        },
      }
    : await auth();
  if (!session?.user?.id) {
    return null;
  }
  try {
    const storedUser = await getStoredUser(session.user);
    if (!storedUser) return { ...session.user, discordId: session.user.id };

    const user: User = {
      id: storedUser.id,
      discordId: storedUser.discord_id,
      runescapeName: storedUser.runescape_name,
      rank: storedUser.rank || "Guest",
      rankPoints: storedUser.rank_points,
      joinDate: new Date(storedUser.join_date || ""),
      progressionData: JSON.parse(JSON.stringify(storedUser.progression_data)),
      image: session.user.image,
      isMember: storedUser.is_member,
      name: session.user.name,
      previousNames: (storedUser.previous_names ?? []).filter((name) => name),
      altNames: storedUser.alt_names ?? [],
      isAdmin: storedUser.is_admin,
    };

    return user;
  } catch (err) {
    console.debug(err);
    return null;
  }
}
