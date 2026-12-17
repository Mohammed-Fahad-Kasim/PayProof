import { notFound } from "next/navigation";
import { ReviewQueue } from "@/components/dashboard/review-queue";
import { getEvent, getReviewQueue } from "@/lib/data.server";

export const instant = false;

export default async function EventReviewQueuePage({ params }: PageProps<"/dashboard/[eventId]">) {
  const { eventId } = await params;
  const event = await getEvent(eventId);
  if (!event) notFound();
  const records = await getReviewQueue(eventId);
  return <ReviewQueue event={event} initialRecords={records} />;
}
