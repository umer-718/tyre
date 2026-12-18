
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

const FULL_ACCESS_ROLES = ["ADMIN", "MANAGER"];

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

function ModuleCard({ href, title, description, icon }) {
  return (
    <a
      href={href}
      className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white">
        {icon}
      </div>

      <h3 className="mt-5 text-base font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-500">
        {description}
      </p>

      <p className="mt-4 text-xs font-semibold text-blue-700">
        Open module
      </p>
    </a>
  );
}

function SectionHeading({ children }) {
  return (
    <div className="mb-4 mt-8 flex items-center gap-3">
      <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
        {children}
      </h2>

      <div className="h-px flex-1 bg-slate-200" />
    </div>
  );
}

/* =========================================================
   DASHBOARD MODULE CONFIGURATION

   Add new dashboard links here when new ERP pages are created.
========================================================= */

const MODULE_GROUPS = [
  {
    title: "Operations",
    modules: [
      {
        href: "/dashboard/inventory",
        title: "Inventory Management",
        description: "View and manage inventory products.",
        icon: "IN",
        permission: ["inventory", "view"],
      },
      {
        href: "/dashboard/inventory/adjustments",
        title: "Stock Adjustments",
        description: "Manage inventory stock adjustments.",
        icon: "SA",
        permission: ["inventory", "update"],
      },
      {
        href: "/dashboard/warehouse-transfers",
        title: "Warehouse Transfers",
        description: "Manage stock transfers between warehouses.",
        icon: "TR",
        permission: ["warehouse_transfers", "view"],
      },
      {
        href: "/dashboard/warehouse-stock-report",
        title: "Warehouse Stock Reports",
        description: "Review warehouse stock and inventory reports.",
        icon: "SR",
        permission: ["warehouse_stock_reports", "view"],
      },
      {
        href: "/dashboard/fitment",
        title: "Vehicle Fitment Management",
        description: "Manage vehicle and tyre fitment information.",
        icon: "VF",
        permission: ["fitment", "view"],
      },
    ],
  },
  {
    title: "Warehouse Management",
    modules: [
      {
        href: "/dashboard/warehouses",
        title: "Warehouse Management",
        description: "Manage warehouses and their operational information.",
        icon: "WH",
        permission: ["warehouses", "view"],
      },
      {
        href: "/dashboard/warehouse-locations",
        title: "Warehouse Locations",
        description: "Manage racks, bins and warehouse storage locations.",
        icon: "LO",
        permission: ["warehouses", "view"],
      },
    ],
  },
  {
    title: "Purchasing",
    modules: [
      {
        href: "/dashboard/purchases",
        title: "Purchases",
        description: "Manage inventory purchases and supplier transactions.",
        icon: "PU",
        permission: ["inventory", "view"],
      },
    ],
  },
  {
    title: "Sales",
    modules: [
      {
        href: "/dashboard/sales",
        title: "Sales",
        description: "Manage sales and customer transactions.",
        icon: "SL",
        permission: ["inventory", "view"],
      },
    ],
  },
  {
    title: "Administration",
    modules: [
      {
        href: "/dashboard/roles",
        title: "Role Management",
        description: "Manage system roles and their permissions.",
        icon: "RO",
        permission: ["settings", "view"],
      },
      {
        href: "/dashboard/users",
        title: "User Management",
        description: "Manage users and their account information.",
        icon: "US",
        permission: ["users", "view"],
      },
      {
        href: "/dashboard/user-warehouses",
        title: "User Warehouse Assignment",
        description: "Control which warehouses users can access.",
        icon: "UA",
        permission: ["users", "view"],
      },
      {
        href: "/dashboard/audit-logs",
        title: "Audit Logs",
        description: "Review recorded system activities and changes.",
        icon: "AL",
        permission: ["settings", "view"],
      },
      {
        href: "/dashboard/settings",
        title: "System Settings",
        description: "Manage ERP configuration and system settings.",
        icon: "ST",
        permission: ["settings", "view"],
      },
    ],
  },
];

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const role = normalizeRole(user.role);
  const hasFullAccess = FULL_ACCESS_ROLES.includes(role);

  /* =========================================================
     DYNAMIC PERMISSION CHECKING

     ADMIN and MANAGER receive all dashboard modules.
     Other roles receive modules according to their permissions.
  ========================================================= */

  const allModules = MODULE_GROUPS.flatMap((group) =>
    group.modules.map((module) => ({
      ...module,
      group: group.title,
    }))
  );

  const permissionResults = await Promise.all(
    allModules.map(async (module) => {
      if (hasFullAccess) {
        return [module.href, true];
      }

      const [moduleKey, action] = module.permission;

      const allowed = await hasPermission(
        user.id,
        moduleKey,
        action
      );

      return [module.href, allowed];
    })
  );

  const permissionMap = new Map(permissionResults);

  const visibleGroups = MODULE_GROUPS.map((group) => ({
    ...group,
    modules: group.modules.filter(
      (module) => permissionMap.get(module.href) === true
    ),
  })).filter((group) => group.modules.length > 0);

  const totalVisibleModules = visibleGroups.reduce(
    (total, group) => total + group.modules.length,
    0
  );

  return (
    <main className="min-w-0 w-full bg-slate-50">
      <div className="mx-auto w-full max-w-[1500px] p-5 sm:p-8">

        {/* WELCOME BANNER */}

        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#101827] via-[#172c4c] to-blue-700 p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-200">
              Tyre ERP Workspace
            </p>

            <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
              Welcome back, {user.full_name}
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100">
              Manage your inventory, warehouses, stock operations
              and business activities from one central workspace.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-white">
              <span className="h-2 w-2 rounded-full bg-green-400" />
              Account active
            </div>
          </div>

          <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-24 h-64 w-64 rounded-full border-[30px] border-white/5" />
        </section>

        {/* ACCOUNT OVERVIEW */}

        <SectionHeading>
          Account Overview
        </SectionHeading>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Full Name
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 font-bold text-blue-700">
                US
              </span>
            </div>

            <p className="mt-4 break-words text-lg font-bold text-slate-900">
              {user.full_name}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Account holder
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Email Address
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 font-bold text-indigo-700">
                @
              </span>
            </div>

            <p className="mt-4 break-all text-base font-bold text-slate-900">
              {user.email}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Registered email
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">
                Account Role
              </p>

              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 font-bold text-emerald-700">
                RL
              </span>
            </div>

            <p className="mt-4 text-lg font-bold text-blue-700">
              {role}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Assigned system role
            </p>
          </div>
        </div>

        {/* DYNAMIC MODULE GROUPS */}

        {visibleGroups.map((group) => (
          <section key={group.title}>
            <SectionHeading>
              {group.title}
            </SectionHeading>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {group.modules.map((module) => (
                <ModuleCard
                  key={module.href}
                  href={module.href}
                  title={module.title}
                  description={module.description}
                  icon={module.icon}
                />
              ))}
            </div>
          </section>
        ))}

        {/* EMPTY STATE */}

        {totalVisibleModules === 0 && (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="font-bold text-slate-900">
              No modules available
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Your account does not currently have access to any
              operational modules. Contact your administrator.
            </p>
          </div>
        )}

        {/* FOOTER */}

        <footer className="mt-10 border-t border-slate-200 py-5 text-center text-xs text-slate-400">
          Tyre ERP Management System
        </footer>

      </div>
    </main>
  );
}
