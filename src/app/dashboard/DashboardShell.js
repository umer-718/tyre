
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./logout-button";

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

function SidebarLink({ href, label, icon, active }) {
  return (
    <Link
      href={href}
      className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
          : "text-slate-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
          active
            ? "bg-white/15 text-white"
            : "bg-white/10 text-slate-300 group-hover:bg-white/15"
        }`}
      >
        {icon}
      </span>

      <span className="min-w-0 flex-1">{label}</span>

      {active && (
        <span className="h-2 w-2 rounded-full bg-white" />
      )}
    </Link>
  );
}

function SidebarSection({ title, children }) {
  return (
    <div>
      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
        {title}
      </p>

      <div className="space-y-1">{children}</div>
    </div>
  );
}

export default function DashboardShell({
  user,
  navigation = {},
  children,
}) {
  const pathname = usePathname();

  const {
    canViewDashboard = false,
    canViewWarehouses = false,
    canViewInventory = false,
    canViewFitment = false,
    canUpdateInventory = false,
    canViewTransfers = false,
    canViewStockReports = false,
    canViewSales = false,
    canViewPurchases = false,
    canViewRoles = false,
    canViewUsers = false,
    canViewUserWarehouses = false,
    canViewAuditLogs = false,
    canViewSettings = false,
  } = navigation;

  // ADMIN and MANAGER visibility.
  // Does not depend on navigation.isAdmin.
  const role = normalizeRole(user?.role);

  const hasAdministrationAccess = [
    "ADMIN",
    "MANAGER",
  ].includes(role);

  // Exact matching for navigation highlighting.
  const isActive = (href) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  const pageTitle = (() => {
    if (pathname.startsWith("/dashboard/inventory/adjustments")) {
      return "Stock Adjustments";
    }

    if (pathname.startsWith("/dashboard/inventory")) {
      return "Inventory Management";
    }

    if (pathname.startsWith("/dashboard/warehouse-transfers")) {
      return "Warehouse Transfers";
    }

    if (pathname.startsWith("/dashboard/warehouse-stock-report")) {
      return "Stock Reports";
    }

    if (pathname.startsWith("/dashboard/warehouse-locations")) {
      return "Warehouse Locations";
    }

    if (pathname.startsWith("/dashboard/warehouses")) {
      return "Warehouse Management";
    }

    if (pathname.startsWith("/dashboard/fitment")) {
      return "Vehicle Fitment";
    }

    if (pathname.startsWith("/dashboard/roles")) {
      return "Role Management";
    }

    if (pathname.startsWith("/dashboard/users")) {
      return "User Management";
    }

    if (pathname.startsWith("/dashboard/user-warehouses")) {
      return "User Assignments";
    }

    if (pathname.startsWith("/dashboard/audit-logs")) {
      return "Audit Logs";
    }

    if (pathname.startsWith("/dashboard/purchases")) {
      return "Purchase Management";
    }

    if (pathname.startsWith("/dashboard/sales")) {
      return "Sales Management";
    }

    return "Dashboard";
  })();

  const initial =
    user?.full_name?.trim()?.charAt(0)?.toUpperCase() || "U";

  // Administration links are visible to ADMIN and MANAGER.
  // Custom roles can use explicit navigation permissions.
  const showRoles =
    hasAdministrationAccess || canViewRoles || canViewSettings;

  const showUsers =
    hasAdministrationAccess || canViewUsers;

  const showUserWarehouses =
    hasAdministrationAccess || canViewUserWarehouses;

  const showAuditLogs =
    hasAdministrationAccess || canViewAuditLogs;

  const showSettings =
    hasAdministrationAccess || canViewSettings;

  const showAdministration =
    showRoles ||
    showUsers ||
    showUserWarehouses ||
    showAuditLogs ||
    showSettings;

  return (
    <div className="min-h-screen bg-[#f4f6fa] lg:flex">

      {/* DESKTOP SIDEBAR */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col bg-[#111315] text-white lg:flex">

        {/* BRAND */}
        <div className="flex h-[82px] shrink-0 items-center gap-3 border-b border-white/10 px-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-lg font-black text-white shadow-lg shadow-blue-900/40">
            T
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-wide">
              TYRE ERP
            </h1>

            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
              Management System
            </p>
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className="sidebar-scrollbar flex-1 space-y-7 overflow-y-auto px-4 py-7">

          <SidebarSection title="Main Menu">

            {canViewDashboard && (
              <SidebarLink
                href="/dashboard"
                label="Dashboard"
                icon="DB"
                active={isActive("/dashboard")}
              />
            )}

            {canViewInventory && (
              <SidebarLink
                href="/dashboard/inventory"
                label="Inventory Management"
                icon="IN"
                active={isActive("/dashboard/inventory")}
              />
            )}

            {canViewSales && (
              <SidebarLink
                href="/dashboard/sales"
                label="Sales"
                icon="SL"
                active={isActive("/dashboard/sales")}
              />
            )}

            {canViewPurchases && (
              <SidebarLink
                href="/dashboard/purchases"
                label="Purchases"
                icon="PU"
                active={isActive("/dashboard/purchases")}
              />
            )}

            {canUpdateInventory && (
              <SidebarLink
                href="/dashboard/inventory/adjustments"
                label="Stock Adjustments"
                icon="SA"
                active={isActive("/dashboard/inventory/adjustments")}
              />
            )}

            {canViewTransfers && (
              <SidebarLink
                href="/dashboard/warehouse-transfers"
                label="Warehouse Transfers"
                icon="TR"
                active={isActive("/dashboard/warehouse-transfers")}
              />
            )}

            {canViewStockReports && (
              <SidebarLink
                href="/dashboard/warehouse-stock-report"
                label="Stock Reports"
                icon="SR"
                active={isActive("/dashboard/warehouse-stock-report")}
              />
            )}

            {canViewFitment && (
              <SidebarLink
                href="/dashboard/fitment"
                label="Vehicle Fitment"
                icon="VF"
                active={isActive("/dashboard/fitment")}
              />
            )}

          </SidebarSection>

          {/* WAREHOUSE */}
          {canViewWarehouses && (
            <SidebarSection title="Warehouse">

              <SidebarLink
                href="/dashboard/warehouses"
                label="Warehouses"
                icon="WH"
                active={isActive("/dashboard/warehouses")}
              />

              <SidebarLink
                href="/dashboard/warehouse-locations"
                label="Racks & Bins"
                icon="LO"
                active={isActive("/dashboard/warehouse-locations")}
              />

            </SidebarSection>
          )}

          {/* ADMINISTRATION */}
          {showAdministration && (
            <SidebarSection title="Administration">

              {showRoles && (
                <SidebarLink
                  href="/dashboard/roles"
                  label="Role Management"
                  icon="RO"
                  active={isActive("/dashboard/roles")}
                />
              )}

              {showUsers && (
                <SidebarLink
                  href="/dashboard/users"
                  label="User Management"
                  icon="US"
                  active={isActive("/dashboard/users")}
                />
              )}

              {showUserWarehouses && (
                <SidebarLink
                  href="/dashboard/user-warehouses"
                  label="User Assignments"
                  icon="UA"
                  active={isActive("/dashboard/user-warehouses")}
                />
              )}

              {showAuditLogs && (
                <SidebarLink
                  href="/dashboard/audit-logs"
                  label="Audit Logs"
                  icon="AL"
                  active={isActive("/dashboard/audit-logs")}
                />
              )}

              

            </SidebarSection>
          )}

        </nav>

        {/* USER FOOTER */}
        <div className="shrink-0 border-t border-white/10 p-4">

          <div className="mb-3 rounded-xl bg-white/5 p-3">
            <p className="text-xs font-semibold text-white">
              Signed in as
            </p>

            <p className="mt-1 truncate text-xs text-slate-400">
              {user?.full_name}
            </p>

            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-blue-400">
              {role}
            </p>
          </div>

          <div className="flex items-center gap-3 px-3 py-2 text-sm text-slate-300">
            <LogoutButton />
          </div>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="flex min-h-screen min-w-0 flex-1 flex-col pb-16 lg:ml-[270px] lg:pb-0">

        {/* HEADER */}
        <header className="sticky top-0 z-30 flex min-h-[82px] items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-4 backdrop-blur-md sm:px-7">

          <div>
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">
              {pageTitle}
            </h2>

            <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
              <Link
                href="/dashboard"
                className="transition hover:text-blue-600"
              >
                Home
              </Link>

              <span>/</span>

              <span className="font-medium text-blue-600">
                {pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">

            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-800">
                {user?.full_name}
              </p>

              <p className="text-xs text-slate-500">
                {user?.email}
              </p>
            </div>

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 ring-2 ring-blue-50">
              {initial}
            </div>

          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="min-w-0 flex-1">
          {children}
        </div>

      </section>

      {/* MOBILE NAVIGATION */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white px-2 py-2 lg:hidden">

        <div className="flex items-center justify-around gap-1">

          {canViewDashboard && (
            <Link
              href="/dashboard"
              className={`rounded-lg px-2 py-2 text-center text-[10px] font-semibold ${
                isActive("/dashboard")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <span className="block text-base">DB</span>
              Dashboard
            </Link>
          )}

          {canViewInventory && (
            <Link
              href="/dashboard/inventory"
              className={`rounded-lg px-2 py-2 text-center text-[10px] font-semibold ${
                isActive("/dashboard/inventory")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <span className="block text-base">IN</span>
              Inventory
            </Link>
          )}

          {canViewWarehouses && (
            <Link
              href="/dashboard/warehouses"
              className={`rounded-lg px-2 py-2 text-center text-[10px] font-semibold ${
                isActive("/dashboard/warehouses")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <span className="block text-base">WH</span>
              Warehouses
            </Link>
          )}

          {showAdministration && (
            <Link
              href="/dashboard/roles"
              className={`rounded-lg px-2 py-2 text-center text-[10px] font-semibold ${
                isActive("/dashboard/roles")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              <span className="block text-base">AD</span>
              Admin
            </Link>
          )}

        </div>
      </div>

    </div>
  );
}
