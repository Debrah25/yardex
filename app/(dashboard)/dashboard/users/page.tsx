import { getUsers, getUserStats } from "@/lib/actions/users";
import { getActiveBranches } from "@/lib/actions/branches";
import { getSession } from "@/lib/rbac";
import { UsersPage } from "@/components/client/users-page";
import { redirect } from "next/navigation";
import type { UserRole } from "@/lib/generated/prisma/client";

export const metadata = {
  title: "Users - Yardex",
};

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string; role?: string }>;
}

export default async function UsersPageRoute({ searchParams }: PageProps) {
  const params = await searchParams;
  const session = await getSession();
  
  if (!session) return null;
  
  // Only SUPER_ADMIN and BRANCH_MANAGER can access user management
  if (!["SUPER_ADMIN", "BRANCH_MANAGER"].includes(session.user.role)) {
    redirect("/dashboard");
  }

  const page = parseInt(params.page || "1");

  const [{ data: users, pagination }, branches, stats] = await Promise.all([
    getUsers({ page, search: params.search, role: params.role as UserRole | undefined }),
    getActiveBranches(),
    getUserStats(),
  ]);

  return (
    <UsersPage
      users={users}
      branches={branches}
      stats={stats}
      currentUserRole={session.user.role}
      pagination={pagination}
    />
  );
}
