import { redirect } from "next/navigation";
import { requireStaffPage } from "@/lib/admin-guard";
import { prisma } from "@/lib/prisma";
import ActionForm from "@/components/admin/ActionForm";
import { Card, PageHeader } from "@/components/admin/ui";
import { createTrip } from "../actions";

export default async function NewTripPage({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  await requireStaffPage("trips", "manage");
  const { booking: id } = await searchParams;
  const booking = id ? await prisma.booking.findFirst({ where: { id, deletedAt: null, status: "confirmed" }, include: { customer: true, trip: true } }) : null;
  if (!booking) redirect("/admin/trips");
  if (booking.trip) redirect(`/admin/trips/${booking.trip.id}`);
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Create trip" description={`Booking ${booking.number} for ${booking.customer.name}`} />
      <Card>
        <ActionForm action={createTrip} submitLabel="Create trip & itinerary">
          <input type="hidden" name="bookingId" value={booking.id} />
          <p className="mb-4 text-sm text-charcoal/70">Creates a trip with an empty day-by-day itinerary sized to the package length. You can then add hotels, transport and a coordinator.</p>
        </ActionForm>
      </Card>
    </div>
  );
}
