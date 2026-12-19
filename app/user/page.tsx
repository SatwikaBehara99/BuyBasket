import { redirect } from "next/navigation";
import { getAuthSession } from "@/lib/auth";
import LogoutButton from "@/components/admin/components/logout-button";

export default async function UserDashboard() {
  const session = await getAuthSession();

  if (!session) {
    redirect("/login");
  }

  const email = session.user?.email ?? "User";

  return (
    <div className="min-h-screen bg-white dark:bg-black p-10 flex justify-between items-center">
      <h1 className="text-3xl font-bold dark:text-white text-gray-900">
        Welcome, {email}
      </h1>
      <LogoutButton />
    </div>
  );
}
