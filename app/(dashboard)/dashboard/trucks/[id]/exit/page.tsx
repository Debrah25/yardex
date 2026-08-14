import { getTruckEntryById } from "@/lib/actions/trucks";
import { getSession } from "@/lib/rbac";
import { TruckExitPage } from "@/components/client/truck-exit-page";
import { notFound, redirect } from "next/navigation";

export const metadata = {
  title: "Exit Truck - Yardex",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TruckExitRoute({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect("/sign-in");
  }

  const { id } = await params;
  const result = await getTruckEntryById(id);

  if (!result.success || !result.data) {
    notFound();
  }

  // Check if already exited
  if (result.data.status === "EXITED") {
    redirect(`/dashboard/trucks/${id}`);
  }

  return <TruckExitPage entry={result.data} />;
}
