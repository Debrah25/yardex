import { getBranchesWithStats } from "@/lib/actions/branches";
import { getSession } from "@/lib/rbac";
import { BranchesList } from "@/components/client/branches-list";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Branches - Yardex",
};

export default async function BranchesPage() {
  const session = await getSession();
  if (!session || session.user.role !== "SUPER_ADMIN") {
    redirect("/dashboard");
  }

  const branches = await getBranchesWithStats();

  return <BranchesList branches={branches} />;
}
