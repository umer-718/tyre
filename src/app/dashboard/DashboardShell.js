
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "./logout-button";

function normalizeRole(role) {
  return String(role ?? "").trim().toUpperCase();
}

function SidebarLink({ href, label, active }) {
  return (
    <Link
      href={href}
      className={`flex items-center rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
          : "text-slate-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className="min-w-0 flex-1">{label}</span>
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

function SubmenuLink({ href, label, active }) {
  return (
    <Link
      href={href}
      className={`block rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
        active
          ? "bg-blue-600 text-white shadow-md shadow-blue-950/20"
          : "text-slate-400 hover:bg-white/10 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
}

export default function DashboardShell({
  user,
  navigation = {},
  children,
}) {
  const pathname = usePathname();

  const [accountOpen, setAccountOpen] = useState(false);
  const [moduleSearch, setModuleSearch] = useState("");

  const [inventoryMenuOpen, setInventoryMenuOpen] = useState(false);
  const [salesMenuOpen, setSalesMenuOpen] = useState(false);
  const [purchasesMenuOpen, setPurchasesMenuOpen] = useState(false);
  const [financeMenuOpen, setFinanceMenuOpen] = useState(false);
  const [warehouseMenuOpen, setWarehouseMenuOpen] = useState(false);

  // ========================================================
  // ROLE DETECTION
  // ========================================================

  const role = normalizeRole(
    user?.role_name ?? user?.role ?? user?.roleName
  );

  const isAdminOrManager = ["ADMIN", "MANAGER"].includes(role);

  // ========================================================
  // PERMISSIONS
  // ADMIN / MANAGER: FULL ACCESS
  // OTHER ROLES: ASSIGNED PERMISSIONS ONLY
  // ========================================================

  const canViewDashboard =
    isAdminOrManager || Boolean(navigation.canViewDashboard);

  const canViewInventory =
    isAdminOrManager || Boolean(navigation.canViewInventory);

  const canCreateInventory =
    isAdminOrManager || Boolean(navigation.canCreateInventory);

  const canUpdateInventory =
    isAdminOrManager || Boolean(navigation.canUpdateInventory);

  const canDeleteInventory =
    isAdminOrManager || Boolean(navigation.canDeleteInventory);

  const canViewStockReports =
    isAdminOrManager || Boolean(navigation.canViewStockReports);

  const canViewSales =
    isAdminOrManager || Boolean(navigation.canViewSales);

  const canViewPurchases =
    isAdminOrManager || Boolean(navigation.canViewPurchases);

  // Administrative navigation is EXCLUSIVELY ADMIN / MANAGER.
  // Assigned settings.view or users.view cannot expose these links.

  const canViewRoles = isAdminOrManager;
  const canViewUsers = isAdminOrManager;
  const canViewAuditLogs = isAdminOrManager;

  const canViewChartOfAccounts =
    isAdminOrManager ||
    Boolean(navigation.canViewChartOfAccounts);

  const canViewAccountingRecords =
    isAdminOrManager ||
    Boolean(navigation.canViewAccountingRecords);

  const canViewWarehouses =
    isAdminOrManager ||
    Boolean(navigation.canViewWarehouses);

  const canViewWarehouseLocations =
    isAdminOrManager ||
    Boolean(navigation.canViewWarehouseLocations);

  const canViewStockAdjustments =
    isAdminOrManager ||
    Boolean(navigation.canViewStockAdjustments);

  // Pricing page uses the inventory module's view permission.
  const canViewPricing =
    isAdminOrManager ||
    Boolean(navigation.canViewPricing) ||
    canViewInventory;

  // ========================================================
  // SEARCH HELPERS
  // ========================================================

  const searchQuery = moduleSearch.trim().toLowerCase();
  const isSearching = searchQuery.length > 0;

  const matchesSearch = (...terms) => {
    if (!searchQuery) return true;

    return terms.some((term) =>
      String(term).toLowerCase().includes(searchQuery)
    );
  };

  const isActive = (href) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }

    return (
      pathname === href ||
      pathname.startsWith(`${href}/`)
    );
  };

  // ========================================================
  // INVENTORY ROUTES
  // ========================================================

  const isInventoryMainRoute =
    pathname === "/dashboard/inventory";

  const isInventoryManualRoute =
    pathname === "/dashboard/inventory/add/manual";

  const isInventoryImportRoute =
    pathname === "/dashboard/inventory/import";

  const isInventoryBrandRoute =
    pathname === "/dashboard/inventory/addbrand" ||
    pathname.startsWith("/dashboard/inventory/addbrand/");

  const isInventoryCategoryRoute =
    pathname === "/dashboard/inventory/addcategory" ||
    pathname.startsWith("/dashboard/inventory/addcategory/");

  const isStockReportsRoute =
    pathname === "/dashboard/warehouse-stock-report" ||
    pathname.startsWith("/dashboard/warehouse-stock-report/");

  const isStockAdjustmentsRoute =
    pathname === "/dashboard/inventory/adjustments" ||
    pathname.startsWith("/dashboard/inventory/adjustments/");

  const isInventoryDetailRoute =
    pathname.startsWith("/dashboard/inventory/") &&
    ![
      "/dashboard/inventory/add/manual",
      "/dashboard/inventory/import",
      "/dashboard/inventory/addbrand",
      "/dashboard/inventory/addcategory",
      "/dashboard/inventory/adjustments",
    ].some(
      (route) =>
        pathname === route ||
        pathname.startsWith(`${route}/`)
    );

  const isInventoryAddRoute =
    isInventoryManualRoute ||
    isInventoryImportRoute ||
    isInventoryBrandRoute ||
    isInventoryCategoryRoute;

  const isInventorySectionRoute =
    isInventoryMainRoute ||
    isInventoryDetailRoute ||
    isInventoryAddRoute ||
    isStockReportsRoute ||
    isStockAdjustmentsRoute;

  // ========================================================
  // PRICING ROUTES
  // ========================================================

  const isPricingRoute =
    pathname === "/dashboard/pricing/products" ||
    pathname.startsWith("/dashboard/pricing/products/");

  // ========================================================
  // SALES ROUTES
  // ========================================================

  const isSalesRoute =
    pathname === "/dashboard/sales";

  const isCustomersRoute =
    pathname === "/dashboard/customers" ||
    pathname.startsWith("/dashboard/customers/");

  const isSalesInvoicesReportRoute =
    pathname === "/dashboard/sales/invoices" ||
    pathname.startsWith("/dashboard/sales/invoices/");

  const isSalesReturnsReportRoute =
    pathname === "/dashboard/sales/returns/report" ||
    pathname.startsWith("/dashboard/sales/returns/report/");

  const isSalesReturnsRoute =
    pathname === "/dashboard/sales/returns" ||
    pathname.startsWith("/dashboard/sales/returns/");

  const isSalesSectionRoute =
    isSalesRoute ||
    isCustomersRoute ||
    isSalesInvoicesReportRoute ||
    isSalesReturnsRoute;

  // ========================================================
  // PURCHASE ROUTES
  // ========================================================

  const isPurchasesMainRoute =
    pathname === "/dashboard/purchases";

  const isAddSupplierRoute =
    pathname === "/dashboard/vendors/add" ||
    pathname.startsWith("/dashboard/vendors/add/");

  const isPurchaseInvoicesReportRoute =
    pathname === "/dashboard/purchases/invoice-report" ||
    pathname.startsWith("/dashboard/purchases/invoice-report/");

  const isPurchaseReturnsReportRoute =
    pathname === "/dashboard/purchases/returns-report" ||
    pathname.startsWith("/dashboard/purchases/returns-report/");

  const isPurchaseReturnsRoute =
    pathname === "/dashboard/purchases/returns" ||
    pathname.startsWith("/dashboard/purchases/returns/");

  const isPurchasesSectionRoute =
    isPurchasesMainRoute ||
    isAddSupplierRoute ||
    isPurchaseInvoicesReportRoute ||
    isPurchaseReturnsRoute ||
    isPurchaseReturnsReportRoute;

  // ========================================================
  // WAREHOUSE ROUTES
  // ========================================================

  const isWarehouseMainRoute =
    pathname === "/dashboard/warehouses";

  const isWarehouseLocationsRoute =
    pathname === "/dashboard/warehouse-locations" ||
    pathname.startsWith("/dashboard/warehouse-locations/");

  const isWarehouseSectionRoute =
    isWarehouseMainRoute ||
    isWarehouseLocationsRoute ||
    isStockAdjustmentsRoute;

  // ========================================================
  // FINANCE ROUTES
  // ========================================================

  const isAccountingRecordsRoute =
    pathname === "/dashboard/chart-of-accounts/records" ||
    pathname.startsWith("/dashboard/chart-of-accounts/records/");

  const isChartOfAccountsMainRoute =
    pathname === "/dashboard/chart-of-accounts";

  const isChartOfAccountsRoute =
    pathname === "/dashboard/chart-of-accounts" ||
    pathname.startsWith("/dashboard/chart-of-accounts/");

  // ========================================================
  // ADMINISTRATION ROUTES
  // ========================================================

  const isRolesRoute =
    pathname === "/dashboard/roles" ||
    pathname.startsWith("/dashboard/roles/");

  const isUsersRoute =
    pathname === "/dashboard/users" ||
    pathname.startsWith("/dashboard/users/");

  const isAuditLogsRoute =
    pathname === "/dashboard/audit-logs" ||
    pathname.startsWith("/dashboard/audit-logs/");

  // ========================================================
  // PAGE TITLE
  // ========================================================

  const pageTitle = (() => {
    if (isPricingRoute) return "Pricing Management";

    if (isInventoryBrandRoute) return "Brand Management";
    if (isInventoryCategoryRoute) return "Category Management";

    if (isInventoryManualRoute) return "Add Product Manually";
    if (isInventoryImportRoute) return "Import Products from Excel";
    if (isStockReportsRoute) return "Inventory Reports";
    if (isStockAdjustmentsRoute) return "Stock Adjustments";
    if (isInventoryMainRoute) return "Inventory Management";

    if (isAccountingRecordsRoute) return "Accounting Records";
    if (isChartOfAccountsRoute) return "Chart of Accounts";

    if (isSalesReturnsReportRoute) return "Sales Returns Report";
    if (isSalesReturnsRoute) return "Sales Returns";
    if (isSalesInvoicesReportRoute) return "Sales Invoices Report";

    if (isPurchaseReturnsReportRoute) return "Purchase Returns Report";
    if (isPurchaseReturnsRoute) return "Purchase Returns";
    if (isPurchaseInvoicesReportRoute) return "Purchase Invoice Report";

    if (isWarehouseLocationsRoute) return "Racks & Bins";
    if (isWarehouseMainRoute) return "Warehouse Management";

    if (isRolesRoute) return "Role Management";
    if (isUsersRoute) return "User Management";
    if (isAuditLogsRoute) return "Audit Logs";

    if (isAddSupplierRoute) return "Add Supplier";
    if (isPurchasesMainRoute) return "Purchase Management";
    if (isCustomersRoute) return "Customer Management";
    if (isSalesRoute) return "Sales";

    return "Dashboard";
  })();

  const initial =
    user?.full_name?.trim()?.charAt(0)?.toUpperCase() || "U";

  // ========================================================
  // ADMINISTRATION SEARCH
  // Only ADMIN / MANAGER can see these modules.
  // ========================================================

  const showRoles =
    canViewRoles &&
    matchesSearch("Role Management", "Roles");

  const showUsers =
    canViewUsers &&
    matchesSearch("User Management", "Users");

  const showAuditLogs =
    canViewAuditLogs &&
    matchesSearch("Audit Logs", "Audit");

  // ========================================================
  // PRICING SEARCH
  // ========================================================

  const showPricing =
    canViewPricing &&
    matchesSearch(
      "Pricing",
      "Pricing Management",
      "Product Pricing",
      "Product Prices",
      "Price Management",
      "Price List",
      "Price Lists",
      "Multi-Level Pricing",
      "Multi Level Pricing",
      "Vendor Pricing",
      "Purchase Pricing",
      "Retail Pricing",
      "Wholesale Pricing",
      "Distributor Pricing",
      "Cost Price",
      "Sale Price"
    );

  // ========================================================
  // FINANCE SEARCH
  // ========================================================

  const showChartOfAccounts =
    canViewChartOfAccounts &&
    matchesSearch(
      "Chart of Accounts",
      "Chart Accounts",
      "Accounts",
      "Accounting",
      "General Ledger",
      "COA",
      "Finance",
      "Financial Accounts"
    );

  const showAccountingRecords =
    canViewChartOfAccounts &&
    matchesSearch(
      "Accounting Records",
      "Account Records",
      "Records",
      "Account Activity",
      "Accounting Activity",
      "Account Transactions",
      "Transactions",
      "Transaction Records",
      "Ledger Records",
      "Financial Records",
      "Finance Records"
    );

  const hasFinanceSubmenuSearch =
    showChartOfAccounts || showAccountingRecords;

  const financeMenuVisible =
    financeMenuOpen ||
    (isSearching && showAccountingRecords);

  // ========================================================
  // INVENTORY SEARCH
  // ========================================================

  const showInventoryManual =
    canViewInventory &&
    matchesSearch(
      "Add Manually",
      "Add Manual",
      "Manual Product",
      "Add Product",
      "Create Product",
      "New Product"
    );

  const showInventoryImport =
    canViewInventory &&
    matchesSearch(
      "Import Excel",
      "Excel Import",
      "Import Products",
      "Product Import",
      "Upload Excel",
      "Spreadsheet"
    );

  const showInventoryBrand =
    canViewInventory &&
    matchesSearch(
      "Add Brand",
      "Brands",
      "Brand Management",
      "Product Brand"
    );

  const showInventoryCategory =
    canViewInventory &&
    matchesSearch(
      "Add Category",
      "Categories",
      "Category Management",
      "Product Category"
    );

  const showInventoryReports =
    canViewInventory &&
    canViewStockReports &&
    matchesSearch(
      "Inventory Reports",
      "Inventory Report",
      "Stock Reports",
      "Stock Report",
      "Warehouse Stock Report",
      "Warehouse Reports",
      "Stock",
      "Reports"
    );

  const hasInventorySubmenuSearch =
    showInventoryManual ||
    showInventoryImport ||
    showInventoryBrand ||
    showInventoryCategory ||
    showInventoryReports;

  // ========================================================
  // SALES SEARCH
  // ========================================================

  const showCustomers = matchesSearch(
    "Customers",
    "Customer",
    "Add Customer",
    "Customer Management",
    "Manage Customers",
    "Client",
    "Clients"
  );

  const showSalesInvoicesReport = matchesSearch(
    "Sales Invoices Report",
    "Sales Invoice Report",
    "Invoices Report",
    "Invoice Report",
    "Sales Invoices",
    "Sales Invoice",
    "Invoices",
    "Invoice"
  );

  const showSalesReturns = matchesSearch(
    "Sales Returns",
    "Sales Return",
    "Return",
    "Returns",
    "Customer Return",
    "Customer Returns",
    "Product Return",
    "Product Returns",
    "Refund",
    "Refunds",
    "Returned Products",
    "Stock Return"
  );

  const showSalesReturnsReport = matchesSearch(
    "Sales Returns Report",
    "Sales Return Report",
    "Returns Report",
    "Return Report",
    "Refund Report",
    "Customer Returns Report",
    "Product Returns Report",
    "Returned Products Report",
    "Stock Returns Report"
  );

  const hasSalesSubmenuSearch =
    showCustomers ||
    showSalesInvoicesReport ||
    showSalesReturns ||
    showSalesReturnsReport;

  // ========================================================
  // PURCHASE SEARCH
  // ========================================================

  const showAddSupplier = matchesSearch(
    "Add Supplier",
    "Add Suppliers",
    "Supplier",
    "Suppliers",
    "Create Supplier",
    "New Supplier",
    "Supplier Management",
    "Manage Suppliers",
    "Supplier Registration",
    "Register Supplier",
    "Vendor",
    "Vendors",
    "Add Vendor",
    "Add Vendors",
    "Create Vendor",
    "New Vendor",
    "Vendor Management",
    "Manage Vendors",
    "Vendor Registration",
    "Supplier Details",
    "Supplier Information"
  );

  const showPurchaseInvoicesReport = matchesSearch(
    "Purchase Invoice Report",
    "Purchase Invoices Report",
    "Purchase Invoice",
    "Purchase Invoices",
    "Invoice Report",
    "Invoices Report",
    "Invoice",
    "Invoices",
    "Purchase Reporting",
    "Supplier Invoice",
    "Supplier Invoices",
    "Supplier Invoice Report",
    "Vendor Invoice",
    "Vendor Invoices",
    "Vendor Invoice Report",
    "Bills",
    "Purchase Bills"
  );

  const showPurchaseReturns = matchesSearch(
    "Purchase Returns",
    "Purchase Return",
    "Return",
    "Returns",
    "Supplier Return",
    "Supplier Returns",
    "Vendor Return",
    "Vendor Returns",
    "Purchase Refund",
    "Purchase Refunds",
    "Supplier Refund",
    "Supplier Refunds",
    "Vendor Refund",
    "Vendor Refunds",
    "Debit Note",
    "Debit Notes",
    "Returned Purchase",
    "Returned Purchases",
    "Return to Supplier",
    "Return to Vendor",
    "Stock Return to Supplier",
    "Purchase Return Management"
  );

  const showPurchaseReturnsReport = matchesSearch(
    "Purchase Returns Report",
    "Purchase Return Report",
    "Purchase Returns",
    "Purchase Return",
    "Supplier Returns Report",
    "Supplier Return Report",
    "Vendor Returns Report",
    "Vendor Return Report",
    "Purchase Debit Note Report",
    "Debit Note Report",
    "Returns Report",
    "Return Report"
  );

  const hasPurchasesSubmenuSearch =
    showAddSupplier ||
    showPurchaseInvoicesReport ||
    showPurchaseReturns ||
    showPurchaseReturnsReport;

  // ========================================================
  // WAREHOUSE SEARCH
  // ========================================================

  const showWarehouseMain =
    canViewWarehouses &&
    matchesSearch("Warehouse", "Warehouse Management");

  const showWarehouseLocations =
    canViewWarehouseLocations &&
    matchesSearch(
      "Racks & Bins",
      "Rack",
      "Racks",
      "Bin",
      "Bins",
      "Locations",
      "Warehouse Locations",
      "Rack Management",
      "Bin Management",
      "Storage Location",
      "Storage Locations"
    );

  const showStockAdjustments =
    canViewStockAdjustments &&
    matchesSearch(
      "Stock Adjustments",
      "Stock Adjustment",
      "Adjustments",
      "Adjustment",
      "Inventory Adjustments",
      "Inventory Adjustment",
      "Stock Correction",
      "Stock Corrections",
      "Quantity Adjustment",
      "Quantity Adjustments"
    );

  const hasWarehouseSubmenuSearch =
    showWarehouseLocations || showStockAdjustments;

  const showWarehouseSection =
    showWarehouseMain ||
    showWarehouseLocations ||
    showStockAdjustments;

  const warehouseMenuVisible =
    warehouseMenuOpen ||
    (isSearching && hasWarehouseSubmenuSearch);

  // ========================================================
  // MAIN MODULE VISIBILITY
  // ========================================================

  const showDashboard =
    canViewDashboard &&
    matchesSearch("Dashboard", "Home");

  const showInventory =
    canViewInventory &&
    matchesSearch(
      "Inventory Management",
      "Inventory",
      "Stock",
      "Products"
    );

  const showInventoryParent =
    canViewInventory &&
    (
      showInventory ||
      (isSearching && hasInventorySubmenuSearch) ||
      isInventorySectionRoute
    );

  const showSales =
    canViewSales &&
    (
      matchesSearch("Sales", "Invoices", "Returns") ||
      (isSearching && hasSalesSubmenuSearch) ||
      isSalesSectionRoute
    );

  const showPurchases =
    canViewPurchases &&
    (
      matchesSearch(
        "Purchases",
        "Purchase",
        "Supplier",
        "Suppliers",
        "Vendor",
        "Vendors",
        "Invoice",
        "Invoices",
        "Bills",
        "Returns",
        "Return"
      ) ||
      (isSearching && hasPurchasesSubmenuSearch) ||
      isPurchasesSectionRoute
    );

  const showMainMenu =
    showDashboard ||
    showInventoryParent ||
    showPricing ||
    showSales ||
    showPurchases;

  const showFinanceContent =
    showChartOfAccounts || showAccountingRecords;

  const showAdministration =
    showRoles || showUsers || showAuditLogs;

  const hasSearchResults =
    showMainMenu ||
    showWarehouseSection ||
    showFinanceContent ||
    showAdministration;

  // ========================================================
  // SUBMENU VISIBILITY
  // ========================================================

  const inventoryMenuVisible =
    inventoryMenuOpen ||
    isInventorySectionRoute ||
    (isSearching && hasInventorySubmenuSearch);

  const salesMenuVisible =
    salesMenuOpen ||
    isSalesSectionRoute ||
    (isSearching && hasSalesSubmenuSearch);

  const purchasesMenuVisible =
    purchasesMenuOpen ||
    isPurchasesSectionRoute ||
    (isSearching && hasPurchasesSubmenuSearch);

  // ========================================================
  // RENDER
  // ========================================================

  return (
    <div className="min-h-screen bg-[#f4f6fa] lg:flex">

      {/* DESKTOP SIDEBAR */}

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[270px] flex-col bg-[#111315] text-white lg:flex">

        {/* BRAND */}

        <div className="flex h-[82px] shrink-0 items-center border-b border-white/10 px-6">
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

        <nav className="sidebar-scrollbar flex-1 space-y-7 overflow-y-auto px-4 py-5">

          {/* MODULE SEARCH */}

          <div className="relative">
            <input
              type="text"
              value={moduleSearch}
              onChange={(event) =>
                setModuleSearch(event.target.value)
              }
              placeholder="Search modules or categories..."
              aria-label="Search dashboard modules and categories"
              className="h-11 w-full rounded-xl border border-white/10 bg-white/[0.06] px-3 pr-10 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-blue-500 focus:bg-white/[0.09] focus:ring-2 focus:ring-blue-500/20"
            />

            {moduleSearch && (
              <button
                type="button"
                onClick={() => setModuleSearch("")}
                aria-label="Clear module search"
                className="absolute inset-y-0 right-3 text-xs font-medium text-slate-400 transition hover:text-white"
              >
                Clear
              </button>
            )}
          </div>

          {/* MAIN MENU */}

          {showMainMenu && (
            <SidebarSection title="Main Menu">

              {showDashboard && (
                <SidebarLink
                  href="/dashboard"
                  label="Dashboard"
                  active={isActive("/dashboard")}
                />
              )}

              {/* INVENTORY */}

              {showInventoryParent && (
                <div className="space-y-1">

                  <div
                    className={`flex items-center rounded-xl transition ${
                      isInventoryMainRoute
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : isInventorySectionRoute
                          ? "bg-white/[0.04]"
                          : ""
                    }`}
                  >
                    <Link
                      href="/dashboard/inventory"
                      className={`min-w-0 flex-1 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isInventoryMainRoute
                          ? "text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Inventory Management
                    </Link>

                    {(showInventoryManual ||
                      showInventoryImport ||
                      showInventoryBrand ||
                      showInventoryCategory ||
                      showInventoryReports) && (
                      <button
                        type="button"
                        onClick={() =>
                          setInventoryMenuOpen((previous) => !previous)
                        }
                        aria-expanded={inventoryMenuVisible}
                        className="mr-2 rounded-lg px-2 py-2 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        {inventoryMenuVisible ? "Hide" : "Show"}
                      </button>
                    )}
                  </div>

                  {inventoryMenuVisible && (
                    <div className="ml-3 space-y-1 border-l border-white/10 py-1 pl-3">

                      {showInventoryManual && (
                        <SubmenuLink
                          href="/dashboard/inventory/add/manual"
                          label="Add Manually"
                          active={isInventoryManualRoute}
                        />
                      )}

                      {showInventoryImport && (
                        <SubmenuLink
                          href="/dashboard/inventory/import"
                          label="Import Excel"
                          active={isInventoryImportRoute}
                        />
                      )}

                      {showInventoryBrand && (
                        <SubmenuLink
                          href="/dashboard/inventory/addbrand"
                          label="Add Brand"
                          active={isInventoryBrandRoute}
                        />
                      )}

                      {showInventoryCategory && (
                        <SubmenuLink
                          href="/dashboard/inventory/addcategory"
                          label="Add Category"
                          active={isInventoryCategoryRoute}
                        />
                      )}

                      {showInventoryReports && (
                        <SubmenuLink
                          href="/dashboard/warehouse-stock-report"
                          label="Inventory Reports"
                          active={isStockReportsRoute}
                        />
                      )}

                    </div>
                  )}
                </div>
              )}

              {/* PRICING MANAGEMENT */}

              {showPricing && (
                <SidebarLink
                  href="/dashboard/pricing/products"
                  label="Pricing Management"
                  active={isPricingRoute}
                />
              )}

              {/* SALES */}

              {showSales && (
                <div className="space-y-1">

                  <div
                    className={`flex items-center rounded-xl transition ${
                      isSalesRoute
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : isSalesSectionRoute
                          ? "bg-white/[0.04]"
                          : ""
                    }`}
                  >
                    <Link
                      href="/dashboard/sales"
                      className={`min-w-0 flex-1 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isSalesRoute
                          ? "text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Sales
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setSalesMenuOpen((previous) => !previous)
                      }
                      aria-expanded={salesMenuVisible}
                      className="mr-2 rounded-lg px-2 py-2 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      {salesMenuVisible ? "Hide" : "Show"}
                    </button>
                  </div>

                  {salesMenuVisible && (
                    <div className="ml-3 space-y-1 border-l border-white/10 py-1 pl-3">

                      {showCustomers && (
                        <SubmenuLink
                          href="/dashboard/customers"
                          label="Add Customers"
                          active={isCustomersRoute}
                        />
                      )}

                      {showSalesInvoicesReport && (
                        <SubmenuLink
                          href="/dashboard/sales/invoices"
                          label="Sales Invoices Report"
                          active={isSalesInvoicesReportRoute}
                        />
                      )}

                      {showSalesReturns && (
                        <SubmenuLink
                          href="/dashboard/sales/returns"
                          label="Sales Returns"
                          active={
                            isSalesReturnsRoute &&
                            !isSalesReturnsReportRoute
                          }
                        />
                      )}

                      {showSalesReturnsReport && (
                        <SubmenuLink
                          href="/dashboard/sales/returns/report"
                          label="Sales Returns Report"
                          active={isSalesReturnsReportRoute}
                        />
                      )}

                    </div>
                  )}
                </div>
              )}

              {/* PURCHASES */}

              {showPurchases && (
                <div className="space-y-1">

                  <div
                    className={`flex items-center rounded-xl transition ${
                      isPurchasesMainRoute
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : isPurchasesSectionRoute
                          ? "bg-white/[0.04]"
                          : ""
                    }`}
                  >
                    <Link
                      href="/dashboard/purchases"
                      className={`min-w-0 flex-1 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isPurchasesMainRoute
                          ? "text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Purchases
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setPurchasesMenuOpen((previous) => !previous)
                      }
                      aria-expanded={purchasesMenuVisible}
                      className="mr-2 rounded-lg px-2 py-2 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                    >
                      {purchasesMenuVisible ? "Hide" : "Show"}
                    </button>
                  </div>

                  {purchasesMenuVisible && (
                    <div className="ml-3 space-y-1 border-l border-white/10 py-1 pl-3">

                      {showAddSupplier && (
                        <SubmenuLink
                          href="/dashboard/vendors/add"
                          label="Add Supplier"
                          active={isAddSupplierRoute}
                        />
                      )}

                      {showPurchaseInvoicesReport && (
                        <SubmenuLink
                          href="/dashboard/purchases/invoice-report"
                          label="Purchase Invoice Report"
                          active={isPurchaseInvoicesReportRoute}
                        />
                      )}

                      {showPurchaseReturns && (
                        <SubmenuLink
                          href="/dashboard/purchases/returns"
                          label="Purchase Returns"
                          active={
                            isPurchaseReturnsRoute &&
                            !isPurchaseReturnsReportRoute
                          }
                        />
                      )}

                      {showPurchaseReturnsReport && (
                        <SubmenuLink
                          href="/dashboard/purchases/returns-report"
                          label="Purchase Returns Report"
                          active={isPurchaseReturnsReportRoute}
                        />
                      )}

                    </div>
                  )}
                </div>
              )}

            </SidebarSection>
          )}

          {/* WAREHOUSE */}

          {showWarehouseSection && (
            <SidebarSection title="Warehouse">

              <div className="space-y-1">

                {showWarehouseMain && (
                  <div
                    className={`flex items-center rounded-xl transition ${
                      isWarehouseMainRoute
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : isWarehouseSectionRoute
                          ? "bg-white/[0.04]"
                          : ""
                    }`}
                  >
                    <Link
                      href="/dashboard/warehouses"
                      className={`min-w-0 flex-1 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                        isWarehouseMainRoute
                          ? "text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Warehouse
                    </Link>

                    {(showWarehouseLocations || showStockAdjustments) && (
                      <button
                        type="button"
                        onClick={() =>
                          setWarehouseMenuOpen((previous) => !previous)
                        }
                        aria-expanded={warehouseMenuVisible}
                        aria-controls="warehouse-submenu"
                        className="mr-2 shrink-0 rounded-lg px-2 py-2 text-[10px] font-semibold text-slate-400 transition hover:bg-white/10 hover:text-white"
                      >
                        {warehouseMenuVisible ? "Hide" : "Show"}
                      </button>
                    )}
                  </div>
                )}

                {(showWarehouseLocations || showStockAdjustments) &&
                  warehouseMenuVisible && (
                    <div
                      id="warehouse-submenu"
                      className="ml-3 space-y-1 border-l border-white/10 py-1 pl-3"
                    >

                      {showWarehouseLocations && (
                        <SubmenuLink
                          href="/dashboard/warehouse-locations"
                          label="Racks & Bins"
                          active={isWarehouseLocationsRoute}
                        />
                      )}

                      {showStockAdjustments && (
                        <SubmenuLink
                          href="/dashboard/inventory/adjustments"
                          label="Stock Adjustments"
                          active={isStockAdjustmentsRoute}
                        />
                      )}

                    </div>
                  )}

              </div>

            </SidebarSection>
          )}

          {/* FINANCE */}

          {showFinanceContent && (
            <SidebarSection title="Finance">

              <div className="space-y-1">

                {showChartOfAccounts && (
                  <div
                    className={`flex items-center rounded-xl transition ${
                      isChartOfAccountsMainRoute
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
                        : isChartOfAccountsRoute
                          ? "bg-white/[0.04]"
                          : ""
                    }`}
                  >
                    <Link
                      href="/dashboard/chart-of-accounts"
                      className={`min-w-0 flex-1 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isChartOfAccountsMainRoute
                          ? "text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      Chart of Accounts
                    </Link>

                    {showAccountingRecords && (
                      <button
                        type="button"
                        onClick={() =>
                          setFinanceMenuOpen((previous) => !previous)
                        }
                        aria-expanded={financeMenuVisible}
                        className="mr-2 rounded-lg px-2 py-2 text-[10px] font-semibold text-slate-400 hover:bg-white/10 hover:text-white"
                      >
                        {financeMenuVisible ? "Hide" : "Show"}
                      </button>
                    )}
                  </div>
                )}

                {showAccountingRecords &&
                  showChartOfAccounts &&
                  financeMenuVisible && (
                    <div className="ml-3 space-y-1 border-l border-white/10 py-1 pl-3">
                      <SubmenuLink
                        href="/dashboard/chart-of-accounts/records"
                        label="Accounting Records"
                        active={isAccountingRecordsRoute}
                      />
                    </div>
                  )}

                {!showChartOfAccounts && showAccountingRecords && (
                  <SubmenuLink
                    href="/dashboard/chart-of-accounts/records"
                    label="Accounting Records"
                    active={isAccountingRecordsRoute}
                  />
                )}

              </div>

            </SidebarSection>
          )}

          {/* ADMINISTRATION: ADMIN / MANAGER ONLY */}

          {showAdministration && (
            <SidebarSection title="Administration">

              {showRoles && (
                <SidebarLink
                  href="/dashboard/roles"
                  label="Role Management"
                  active={isRolesRoute}
                />
              )}

              {showUsers && (
                <SidebarLink
                  href="/dashboard/users"
                  label="User Management"
                  active={isUsersRoute}
                />
              )}

              {showAuditLogs && (
                <SidebarLink
                  href="/dashboard/audit-logs"
                  label="Audit Logs"
                  active={isAuditLogsRoute}
                />
              )}

            </SidebarSection>
          )}

          {/* NO SEARCH RESULTS */}

          {isSearching && !hasSearchResults && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-6 text-center">

              <p className="text-sm font-semibold text-slate-300">
                No modules found
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Try another module or category name.
              </p>

              <button
                type="button"
                onClick={() => setModuleSearch("")}
                className="mt-3 text-xs font-semibold text-blue-400 hover:text-blue-300"
              >
                Clear search
              </button>

            </div>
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

          <div className="min-w-0">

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

              {isAccountingRecordsRoute ? (
                <>
                  {canViewChartOfAccounts && (
                    <>
                      <Link
                        href="/dashboard/chart-of-accounts"
                        className="transition hover:text-blue-600"
                      >
                        Chart of Accounts
                      </Link>
                      <span>/</span>
                    </>
                  )}

                  <span className="font-medium text-blue-600">
                    Accounting Records
                  </span>
                </>
              ) : isWarehouseMainRoute ? (
                <span className="font-medium text-blue-600">
                  Warehouse
                </span>
              ) : isWarehouseLocationsRoute ? (
                <>
                  <Link
                    href="/dashboard/warehouses"
                    className="transition hover:text-blue-600"
                  >
                    Warehouse
                  </Link>

                  <span>/</span>

                  <span className="font-medium text-blue-600">
                    Racks & Bins
                  </span>
                </>
              ) : isStockAdjustmentsRoute ? (
                <>
                  <Link
                    href="/dashboard/warehouses"
                    className="transition hover:text-blue-600"
                  >
                    Warehouse
                  </Link>

                  <span>/</span>

                  <span className="font-medium text-blue-600">
                    Stock Adjustments
                  </span>
                </>
              ) : isPricingRoute ? (
                <span className="font-medium text-blue-600">
                  Pricing Management
                </span>
              ) : (
                <span className="font-medium text-blue-600">
                  {pageTitle}
                </span>
              )}

            </div>
          </div>

          {/* ACCOUNT DROPDOWN */}

          <div className="relative flex shrink-0 items-center gap-3">

            <div className="hidden text-right sm:block">

              <p className="text-sm font-semibold text-slate-800">
                {user?.full_name}
              </p>

              <p className="text-xs text-slate-500">
                {user?.email}
              </p>

            </div>

            <button
              type="button"
              onClick={() =>
                setAccountOpen((previous) => !previous)
              }
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setAccountOpen(false);
                }
              }}
              aria-expanded={accountOpen}
              aria-label="Open account overview"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700 ring-2 ring-blue-50 transition hover:bg-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {initial}
            </button>

            {accountOpen && (
              <>
                <button
                  type="button"
                  aria-label="Close account overview"
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setAccountOpen(false)}
                />

                <div className="absolute right-0 top-full z-50 mt-3 w-[320px] max-w-[calc(100vw-32px)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">

                  <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">

                    <p className="text-sm font-bold text-slate-900">
                      Account Overview
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Your registered account information
                    </p>

                  </div>

                  <div className="p-5">

                    <div className="mb-4 flex items-center gap-3">

                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-base font-bold text-blue-700">
                        {initial}
                      </div>

                      <div className="min-w-0">

                        <p className="truncate text-sm font-semibold text-slate-900">
                          {user?.full_name || "Not available"}
                        </p>

                        <p className="truncate text-xs text-slate-500">
                          {user?.email || "Not available"}
                        </p>

                      </div>

                    </div>

                    <div className="overflow-hidden rounded-xl border border-slate-200">

                      <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-2 border-b border-slate-100 px-3 py-3">

                        <span className="text-xs font-medium text-slate-500">
                          Full Name
                        </span>

                        <span className="break-words text-right text-xs font-semibold text-slate-800">
                          {user?.full_name || "Not available"}
                        </span>

                      </div>

                      <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-2 border-b border-slate-100 px-3 py-3">

                        <span className="text-xs font-medium text-slate-500">
                          Email Address
                        </span>

                        <span className="break-all text-right text-xs font-semibold text-slate-800">
                          {user?.email || "Not available"}
                        </span>

                      </div>

                      <div className="grid grid-cols-[105px_minmax(0,1fr)] items-center gap-2 px-3 py-3">

                        <span className="text-xs font-medium text-slate-500">
                          Account Role
                        </span>

                        <span className="text-right text-xs font-bold text-blue-700">
                          {role || "Not available"}
                        </span>

                      </div>

                    </div>

                  </div>

                  <div className="border-t border-slate-100 px-5 py-3">

                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <LogoutButton />
                    </div>

                  </div>

                </div>
              </>
            )}

          </div>
        </header>

        {/* PAGE CONTENT */}

        <div className="min-w-0 flex-1">
          {children}
        </div>

      </section>

      {/* MOBILE NAVIGATION */}

      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white px-2 py-2 lg:hidden">

        <div className="flex items-center gap-1 overflow-x-auto">

          {canViewDashboard && (
            <Link
              href="/dashboard"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isActive("/dashboard")
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Dashboard
            </Link>
          )}

          {canViewInventory && (
            <Link
              href="/dashboard/inventory"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isInventorySectionRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Inventory
            </Link>
          )}

          {/* PRICING MANAGEMENT - MOBILE */}

          {canViewPricing && (
            <Link
              href="/dashboard/pricing/products"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isPricingRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Pricing
            </Link>
          )}

          {canViewSales && (
            <Link
              href="/dashboard/sales"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isSalesSectionRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Sales
            </Link>
          )}

          {canViewPurchases && (
            <Link
              href="/dashboard/purchases"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isPurchasesSectionRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Purchases
            </Link>
          )}

          {canViewWarehouses && (
            <Link
              href="/dashboard/warehouses"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isWarehouseMainRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Warehouse
            </Link>
          )}

          {canViewWarehouseLocations && (
            <Link
              href="/dashboard/warehouse-locations"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isWarehouseLocationsRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Racks & Bins
            </Link>
          )}

          {canViewStockAdjustments && (
            <Link
              href="/dashboard/inventory/adjustments"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isStockAdjustmentsRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Adjustments
            </Link>
          )}

          {canViewChartOfAccounts && (
            <Link
              href="/dashboard/chart-of-accounts"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isChartOfAccountsMainRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Accounts
            </Link>
          )}

          {canViewAccountingRecords && (
            <Link
              href="/dashboard/chart-of-accounts/records"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isAccountingRecordsRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Accounting Records
            </Link>
          )}

          {/* ADMIN / MANAGER ONLY */}

          {canViewRoles && (
            <Link
              href="/dashboard/roles"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isRolesRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Roles
            </Link>
          )}

          {canViewUsers && (
            <Link
              href="/dashboard/users"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isUsersRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Users
            </Link>
          )}

          {canViewAuditLogs && (
            <Link
              href="/dashboard/audit-logs"
              className={`shrink-0 rounded-lg px-3 py-2 text-center text-[10px] font-semibold ${
                isAuditLogsRoute
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-500"
              }`}
            >
              Audit Logs
            </Link>
          )}

        </div>
      </div>

    </div>
  );
}
