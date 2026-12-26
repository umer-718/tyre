
import { Suspense } from "react";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import DashboardShell from "./DashboardShell";

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

function getUserRole(user) {
  return normalizeRole(
    user?.role_name ?? user?.role ?? user?.roleName
  );
}

// ========================================================
// AUTHENTICATED DASHBOARD
// ========================================================

async function AuthenticatedDashboardLayout({ children }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const role = getUserRole(user);
  const hasFullAccess = FULL_ACCESS_ROLES.includes(role);

  async function checkPermission(moduleKey, action = "view") {
    if (hasFullAccess) {
      return true;
    }

    return Boolean(
      await hasPermission(user.id, moduleKey, action)
    );
  }

  const [
    canViewDashboard,

    canViewInventory,
    canCreateInventory,
    canUpdateInventory,
    canDeleteInventory,

    canViewStockReports,

    canViewSales,
    canViewPurchases,

    canViewRoles,
    canViewUsers,
    canViewAuditLogs,

    canViewChartOfAccounts,
    canViewAccountingRecords,

    canViewWarehouses,
    canViewWarehouseLocations,
    canViewStockAdjustments,
  ] = await Promise.all([
    checkPermission("dashboard", "view"),

    checkPermission("inventory", "view"),
    checkPermission("inventory", "create"),
    checkPermission("inventory", "update"),
    checkPermission("inventory", "delete"),

    checkPermission("warehouse_stock_reports", "view"),

    checkPermission("sales", "view"),
    checkPermission("purchasing", "view"),

    checkPermission("settings", "view"),
    checkPermission("users", "view"),
    checkPermission("settings", "view"),

    checkPermission("chart_of_accounts", "view"),
    checkPermission("chart_of_accounts", "view"),

    checkPermission("warehouses", "view"),
    checkPermission("warehouses", "view"),
    checkPermission("inventory", "view"),
  ]);

  const navigation = {
    canViewDashboard,

    canViewInventory,
    canCreateInventory,
    canUpdateInventory,
    canDeleteInventory,

    canViewStockReports,

    canViewSales,
    canViewPurchases,

    // Administrative modules are visible only to ADMIN and MANAGER.
    canViewRoles: hasFullAccess,
    canViewUsers: hasFullAccess,
    canViewAuditLogs: hasFullAccess,

    canViewChartOfAccounts,
    canViewAccountingRecords,

    canViewWarehouses,
    canViewWarehouseLocations,
    canViewStockAdjustments,
  };

  return (
    <DashboardShell
      user={user}
      navigation={navigation}
    >
      {children}
    </DashboardShell>
  );
}

// ========================================================
// DASHBOARD LAYOUT
// ========================================================

export default function DashboardLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <p className="text-sm font-medium text-slate-500">
            Loading dashboard...
          </p>
        </div>
      }
    >
      <AuthenticatedDashboardLayout>
        {children}
      </AuthenticatedDashboardLayout>
    </Suspense>
  );
}
