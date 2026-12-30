import { HospitalDetailScreen } from "@/features/hospitals/components/HospitalDetailScreen";

export default async function HospitalPage({ params }: PageProps<"/hospitals/[id]">) {
  const { id } = await params;
  return <HospitalDetailScreen hospitalId={decodeURIComponent(id)} />;
}
