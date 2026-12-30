import { Suspense } from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { TilePageWrapper } from "./TilePage";
import Loading from "./loading";
import { TileProgressHydrator } from "./TileProgressHydrator";
import { getEvent, getTile, getTileProgress } from "@/lib/fetch/getBingo";
import { canOpenEvent } from "@/lib/events";
import { getAuthUser } from "@/lib/fetch/getAuthUser";
import { EventWithDetails, TileWithTasks } from "@/lib/types/v2";
import DropToaster from "../../_components/DropToaster";
import { BingoQueryProvider } from "../../_components/BingoQueryProvider";

/** The tile and its own event, or a 404 while that event is unreleased. */
async function loadTile(
  tileId: string,
): Promise<{ tile: TileWithTasks; event: EventWithDetails }> {
  const [tile, user] = await Promise.all([getTile(tileId), getAuthUser()]);
  if (!tile.event_id) notFound();
  const event = await getEvent(tile.event_id);
  if (!canOpenEvent(event, user?.isAdmin)) notFound();
  return { tile, event };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string; tileId: string }>;
}): Promise<Metadata> {
  const { tileId } = await params;
  const { tile, event } = await loadTile(tileId);
  return {
    title: tile.name,
    description: `The ${tile.name} tile for the Stability clan event ${event.name}`,
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; tileId: string }>;
}) {
  const { tileId } = await params;
  const { tile, event } = await loadTile(tileId);

  return (
    <div className="flex max-w-5xl mx-auto flex-col items-center justify-center">
      <Suspense fallback={<Loading />}>
        <TileContent event={event} tile={tile} />
      </Suspense>
    </div>
  );
}

function TileContent({
  event,
  tile,
}: {
  event: EventWithDetails;
  tile: TileWithTasks;
}) {
  return (
    <>
      <TilePageWrapper tile={tile}>
        <Suspense fallback={null}>
          <ProgressContent tileId={tile.id} />
        </Suspense>
      </TilePageWrapper>
      <BingoQueryProvider>
        <DropToaster teams={event.teams} eventId={event.id} />
      </BingoQueryProvider>
    </>
  );
}

async function ProgressContent({ tileId }: { tileId: string }) {
  const progress = await getTileProgress(tileId);
  return <TileProgressHydrator teamProgresses={progress.teams} />;
}
