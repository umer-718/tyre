import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

const ALLOWED_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

export default async function AuditLogsLayout({ children }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const role = normalizeRole(
    user.role_name ?? user.role ?? user.roleName
  );

  if (!ALLOWED_ROLES.includes(role)) {
    redirect("/dashboard");
  }

  return children;
}