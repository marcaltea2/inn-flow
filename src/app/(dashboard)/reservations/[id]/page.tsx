import { ReservationDetail } from "./_components/reservation-detail";

export default async function ReservationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReservationDetail reservationId={id} />;
}