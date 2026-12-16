import type { Metadata } from "next";
import { CreateEventForm } from "@/components/dashboard/create-event-form";

export const metadata: Metadata = {
  title: "Create event · PayProof",
  description: "Create a registration link for your club event.",
};

export default function CreateEventPage() {
  return (
    <div className="create-event-page">
      <header className="create-page-header">
        <h1>Create event</h1>
        <p>Students will pay to your UPI ID and upload their payment screenshot.</p>
      </header>
      <CreateEventForm />
    </div>
  );
}
