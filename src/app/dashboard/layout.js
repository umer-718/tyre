
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import DashboardShell from "./DashboardShell";

export const instant = false;

export default async function DashboardLayout({ children }) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const isAdmin = user.role === "ADMIN";

  const [
    canViewDashboard,
    canViewWarehouses,
    canViewInventory,
    canViewFitment,
    canUpdateInventory,
    canViewTransfers,
    canViewStockReports,
  ] = await Promise.all([
    hasPermission(user.id, "dashboard", "view"),
    hasPermission(user.id, "warehouses", "view"),
    hasPermission(user.id, "inventory", "view"),
    hasPermission(user.id, "fitment", "view"),
    hasPermission(user.id, "inventory", "update"),
    hasPermission(user.id, "warehouse_transfers", "view"),
    hasPermission(user.id, "warehouse_stock_reports", "view"),
  ]);

  // Sales and Purchases both use Inventory permissions.
  const navigation = {
    canViewDashboard,
    canViewWarehouses,
    canViewInventory,
    canViewFitment,
    canUpdateInventory,
    canViewTransfers,
    canViewStockReports,
    canViewSales: canViewInventory,
    canViewPurchases: canViewInventory,
    isAdmin,
  };

  return (
    <DashboardShell user={user} navigation={navigation}>
      {children}
    </DashboardShell>
  );
}
