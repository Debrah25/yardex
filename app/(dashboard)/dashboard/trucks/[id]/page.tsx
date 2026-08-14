import { getTruckEntryById } from "@/lib/actions/trucks";
import { getSession } from "@/lib/rbac";
import { TruckDetailsPage } from "@/components/client/truck-details-page";
import { notFound, redirect } from "next/navigation";

export const metadata = {
  title: "Truck Details - Yardex",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TruckDetailsRoute({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const result = await getTruckEntryById(id);

  if (!result.success || !result.data) {
    notFound();
  }

  return <TruckDetailsPage entry={result.data} />;
}
