"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

const ACCOUNT_TYPES = [
  { value: "ASSET", label: "Assets" },
  { value: "LIABILITY", label: "Liabilities" },
  { value: "EQUITY", label: "Equity" },
  { value: "REVENUE", label: "Revenue" },
  { value: "EXPENSE", label: "Expenses" },
];

const EMPTY_FORM = {
  accountCode: "",
  accountName: "",
  accountType: "ASSET",
  accountSubtype: "",
  normalBalance: "DEBIT",
  parentAccountId: "",
  description: "",
  isGroup: false,
  isPaymentAccount: false,
  isPurchaseAccount: false,
  allowManualJournal: true,
  isActive: true,
};

function getAccountId(account) {
  return account?.id ?? account?.account_id;
}

function getParentId(account) {
  const value = account?.parent_account_id ?? account?.parentAccountId;
  return value === null || value === undefined ? "" : String(value);
}

function getAccountCode(account) {
  return account?.account_code ?? account?.accountCode ?? "";
}

function getAccountName(account) {
  return account?.account_name ?? account?.accountName ?? "";
}

function getAccountType(account) {
  return String(
    account?.account_type ?? account?.accountType ?? ""
  ).toUpperCase();
}

function isActive(account) {
  return Number(account?.is_active ?? account?.isActive ?? 0) === 1 ||
    account?.is_active === true ||
    account?.isActive === true;
}

function isGroup(account) {
  return Number(account?.is_group ?? account?.isGroup ?? 0) === 1 ||
    account?.is_group === true ||
    account?.isGroup === true;
}

function formatType(type) {
  return ACCOUNT_TYPES.find((item) => item.value === type)?.label ?? type;
}

function buildTree(accounts) {
  const accountMap = new Map();
  const roots = [];

  accounts.forEach((account) => {
    accountMap.set(String(getAccountId(account)), {
      ...account,
      children: [],
    });
  });

  accountMap.forEach((account) => {
    const parentId = getParentId(account);

    if (parentId && accountMap.has(parentId)) {
      accountMap.get(parentId).children.push(account);
    } else {
      roots.push(account);
    }
  });

  const sortAccounts = (items) => {
    items.sort((a, b) =>
      String(getAccountCode(a)).localeCompare(
        String(getAccountCode(b)),
        undefined,
        { numeric: true }
      )
    );

    items.forEach((item) => sortAccounts(item.children));
  };

  sortAccounts(roots);
  return roots;
}

function countAccounts(accounts) {
  return accounts.reduce(
    (total, account) =>
      total + 1 + countAccounts(account.children || []),
    0
  );
}

function getErrorMessage(data, fallback) {
  return data?.message || data?.error || fallback;
}

function getPermissionKey(moduleKey, action) {
  return `${String(moduleKey).toLowerCase()}.${String(action).toLowerCase()}`;
}

export default function ChartOfAccountsPage() {
  const [accounts, setAccounts] = useState([]);

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [permissions, setPermissions] = useState([]);
  const [permissionError, setPermissionError] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [expanded, setExpanded] = useState({});
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  /*
   * Permission lookup.
   *
   * The API returns all permissions assigned to the current user's role.
   * ADMIN and MANAGER should receive all permissions from getUserPermissions().
   */
  const permissionSet = useMemo(() => {
    const result = new Set();

    permissions.forEach((permission) => {
      if (!permission) return;

      const moduleKey =
  permission.module ??
  permission.module_key ??
  permission.moduleKey;

const action = permission.action;

if (moduleKey && action) {
  result.add(getPermissionKey(moduleKey, action));
}
    });

    return result;
  }, [permissions]);

  const can = useCallback(
    (module, action) => {
      return permissionSet.has(getPermissionKey(module, action));
    },
    [permissionSet]
  );

  const canView = can("chart_of_accounts", "view");
  const canCreate = can("chart_of_accounts", "create");
  const canUpdate = can("chart_of_accounts", "update");
  const canDelete = can("chart_of_accounts", "delete");

  /*
   * Load permissions first.
   * Accounts are not requested until view permission is confirmed.
   */
  useEffect(() => {
    let cancelled = false;

    async function loadPermissions() {
      setPermissionLoading(true);
      setPermissionError("");

      try {
        const response = await fetch("/api/auth/permissions", {
          method: "GET",
          cache: "no-store",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok || data?.success === false) {
          throw new Error(
            getErrorMessage(
              data,
              "Unable to verify your Chart of Accounts permissions."
            )
          );
        }

        if (!Array.isArray(data?.permissions)) {
          throw new Error("Invalid permissions response from server.");
        }

        if (!cancelled) {
          setPermissions(data.permissions);
        }
      } catch (err) {
        if (!cancelled) {
          setPermissions([]);
          setPermissionError(
            err.message || "Unable to verify permissions."
          );
        }
      } finally {
        if (!cancelled) {
          setPermissionLoading(false);
        }
      }
    }

    loadPermissions();

    return () => {
      cancelled = true;
    };
  }, []);

  const fetchAccounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/chart-of-accounts", {
        method: "GET",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || data?.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to load chart of accounts.")
        );
      }

      const rows = Array.isArray(data)
        ? data
        : Array.isArray(data?.accounts)
          ? data.accounts
          : Array.isArray(data?.data?.accounts)
            ? data.data.accounts
            : [];

      setAccounts(rows);

      const initialExpanded = {};

      rows.forEach((account) => {
        if (isGroup(account)) {
          initialExpanded[String(getAccountId(account))] = true;
        }
      });

      setExpanded(initialExpanded);
    } catch (err) {
      setError(err.message || "Unable to load chart of accounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  if (permissionLoading || !canView || permissionError) {
    return;
  }

  let cancelled = false;

  async function loadAccounts() {
    if (cancelled) return;
    await fetchAccounts();
  }

  loadAccounts();

  return () => {
    cancelled = true;
  };
}, [permissionLoading, canView, permissionError, fetchAccounts]);

  const filteredAccounts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesSearch =
        !normalizedSearch ||
        String(getAccountCode(account))
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(getAccountName(account))
          .toLowerCase()
          .includes(normalizedSearch) ||
        String(account.account_subtype || "")
          .toLowerCase()
          .includes(normalizedSearch);

      const matchesType =
        typeFilter === "ALL" ||
        getAccountType(account) === typeFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && isActive(account)) ||
        (statusFilter === "INACTIVE" && !isActive(account));

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [accounts, search, typeFilter, statusFilter]);

  const tree = useMemo(
    () => buildTree(filteredAccounts),
    [filteredAccounts]
  );

  const activeCount = accounts.filter(isActive).length;
  const groupCount = accounts.filter(isGroup).length;
  const postingCount = accounts.filter(
    (account) => !isGroup(account)
  ).length;

  const parentOptions = useMemo(() => {
    return accounts
      .filter((account) => {
        if (!isGroup(account) || !isActive(account)) return false;

        if (
          editingAccount &&
          String(getAccountId(account)) ===
          String(getAccountId(editingAccount))
        ) {
          return false;
        }

        return getAccountType(account) === form.accountType;
      })
      .sort((a, b) =>
        String(getAccountCode(a)).localeCompare(
          String(getAccountCode(b)),
          undefined,
          { numeric: true }
        )
      );
  }, [accounts, editingAccount, form.accountType]);

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function openCreateModal() {
    if (!canCreate) {
      setError("You do not have permission to create accounts.");
      return;
    }

    setEditingAccount(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEditModal(account) {
    if (!canUpdate) {
      setError("You do not have permission to update accounts.");
      return;
    }

    setEditingAccount(account);

    setForm({
      accountCode: getAccountCode(account),
      accountName: getAccountName(account),
      accountType: getAccountType(account),
      accountSubtype: account.account_subtype || "",
      normalBalance: account.normal_balance || "DEBIT",
      parentAccountId: getParentId(account),
      description: account.description || "",
      isGroup: isGroup(account),

      isPaymentAccount:
        Number(account.is_payment_account ?? 0) === 1 ||
        account.is_payment_account === true,

      isPurchaseAccount:
        Number(account.is_purchase_account ?? 0) === 1 ||
        account.is_purchase_account === true,

      allowManualJournal:
        Number(account.allow_manual_journal ?? 1) === 1 ||
        account.allow_manual_journal === true,

      isActive: isActive(account),
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingAccount(null);
    setForm({ ...EMPTY_FORM });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (editingAccount && !canUpdate) {
      setError("You do not have permission to update accounts.");
      return;
    }

    if (!editingAccount && !canCreate) {
      setError("You do not have permission to create accounts.");
      return;
    }

    if (!form.accountCode.trim()) {
      setError("Account code is required.");
      return;
    }

    if (!form.accountName.trim()) {
      setError("Account name is required.");
      return;
    }

    if (!form.accountType) {
      setError("Please select an account type.");
      return;
    }

    if (!form.normalBalance) {
      setError("Please select a normal balance.");
      return;
    }

    if (form.parentAccountId) {
      const selectedParent = accounts.find(
        (account) =>
          String(getAccountId(account)) ===
          String(form.parentAccountId)
      );

      if (!selectedParent || !isGroup(selectedParent)) {
        setError("Please select a valid parent group.");
        return;
      }

      if (getAccountType(selectedParent) !== form.accountType) {
        setError(
          "Parent and child accounts must have the same account type."
        );
        return;
      }
    }

    const isEligibleAsset =
      form.accountType === "ASSET" && !form.isGroup;

    const payload = {
      accountCode: form.accountCode.trim(),
      accountName: form.accountName.trim(),
      accountType: form.accountType,
      accountSubtype: form.accountSubtype.trim(),
      normalBalance: form.normalBalance,

      parentAccountId: form.parentAccountId
        ? Number(form.parentAccountId)
        : null,

      description: form.description.trim(),
      isGroup: Boolean(form.isGroup),

      isPaymentAccount:
        isEligibleAsset && Boolean(form.isPaymentAccount),

      isPurchaseAccount:
        isEligibleAsset && Boolean(form.isPurchaseAccount),

      allowManualJournal: Boolean(form.allowManualJournal),
      isActive: Boolean(form.isActive),
    };

    setSaving(true);

    try {
      const url = editingAccount
        ? `/api/chart-of-accounts/${getAccountId(editingAccount)}`
        : "/api/chart-of-accounts";

      const response = await fetch(url, {
        method: editingAccount ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || data?.success === false) {
        throw new Error(
          getErrorMessage(
            data,
            editingAccount
              ? "Unable to update account."
              : "Unable to create account."
          )
        );
      }

      setModalOpen(false);
      setEditingAccount(null);
      setForm({ ...EMPTY_FORM });

      setSuccess(
        data?.message ||
        (editingAccount
          ? "Account updated successfully."
          : "Account created successfully.")
      );

      await fetchAccounts();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(account) {
    if (!canDelete) {
      setError("You do not have permission to deactivate accounts.");
      return;
    }

    if (!isActive(account)) return;

    const accountName = getAccountName(account);

    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${accountName}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/chart-of-accounts/${getAccountId(account)}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const data = await response.json();

      if (!response.ok || data?.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to deactivate account.")
        );
      }

      setSuccess(data?.message || "Account deactivated successfully.");
      await fetchAccounts();
    } catch (err) {
      setError(err.message || "Unable to deactivate account.");
    }
  }

  async function handleReactivate(account) {
    if (!canUpdate) {
      setError("You do not have permission to reactivate accounts.");
      return;
    }

    if (isActive(account)) return;

    const confirmed = window.confirm(
      `Reactivate "${getAccountName(account)}"?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/chart-of-accounts/${getAccountId(account)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isActive: true,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data?.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to reactivate account.")
        );
      }

      setSuccess(data?.message || "Account reactivated successfully.");
      await fetchAccounts();
    } catch (err) {
      setError(err.message || "Unable to reactivate account.");
    }
  }

  function toggleExpanded(accountId) {
    const key = String(accountId);

    setExpanded((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function expandAll() {
    const next = {};

    accounts.forEach((account) => {
      if (isGroup(account)) {
        next[String(getAccountId(account))] = true;
      }
    });

    setExpanded(next);
  }

  function collapseAll() {
    setExpanded({});
  }

  function renderAccountRows(items, level = 0) {
    return items.flatMap((account) => {
      const accountId = getAccountId(account);
      const key = String(accountId);
      const group = isGroup(account);
      const children = account.children || [];
      const hasChildren = children.length > 0;
      const isExpanded = Boolean(expanded[key]);
      const active = isActive(account);

      const row = (
        <tr
          key={key}
          className="border-b border-gray-100 transition hover:bg-gray-50"
        >
          <td className="px-4 py-3">
            <div
              className="flex min-w-[240px] items-center gap-2"
              style={{ paddingLeft: `${level * 24}px` }}
            >
              {group ? (
                <button
                  type="button"
                  onClick={() => toggleExpanded(accountId)}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100"
                  title={isExpanded ? "Collapse group" : "Expand group"}
                >
                  <svg
                    className={`h-3.5 w-3.5 transition-transform ${isExpanded ? "rotate-90" : ""
                      }`}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M7.21 14.77a.75.75 0 0 1 .02-1.06L10.94 10 7.23 6.29a.75.75 0 1 1 1.06-1.06l4.24 4.24a.75.75 0 0 1 0 1.06l-4.24 4.24a.75.75 0 0 1-1.08 0Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              ) : (
                <span className="h-6 w-6 shrink-0" />
              )}

              <span
                className={`font-mono text-sm ${group ? "font-bold text-gray-900" : "text-gray-600"
                  }`}
              >
                {getAccountCode(account)}
              </span>
            </div>
          </td>

          <td className="px-4 py-3">
            <div className="flex min-w-[220px] items-center gap-2">
              {group ? (
                <svg
                  className="h-4 w-4 shrink-0 text-gray-700"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M2.5 4.75A1.75 1.75 0 0 1 4.25 3h4.19c.46 0 .9.18 1.23.51l1.32 1.32c.14.14.33.22.53.22h4.23A1.75 1.75 0 0 1 17.5 6.8v8.45A1.75 1.75 0 0 1 15.75 17h-11A2.25 2.25 0 0 1 2.5 14.75v-10Z" />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4 shrink-0 text-gray-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <circle cx="10" cy="10" r="3.5" />
                </svg>
              )}

              <span
                className={`text-sm ${group
                    ? "font-semibold text-gray-900"
                    : "font-medium text-gray-700"
                  }`}
              >
                {getAccountName(account)}
              </span>

              {account.is_system_account === 1 ||
                account.is_system_account === true ? (
                <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-500">
                  System
                </span>
              ) : null}
            </div>
          </td>

          <td className="px-4 py-3 text-sm text-gray-600">
            {formatType(getAccountType(account))}
          </td>

          <td className="px-4 py-3 text-sm text-gray-600">
            {account.account_subtype || "—"}
          </td>

          <td className="px-4 py-3">
            <span
              className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${String(account.normal_balance).toUpperCase() === "CREDIT"
                  ? "bg-gray-100 text-gray-700"
                  : "bg-white text-gray-700 ring-1 ring-inset ring-gray-200"
                }`}
            >
              {account.normal_balance || "—"}
            </span>
          </td>

          <td className="px-4 py-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${active
                  ? "bg-gray-100 text-gray-800"
                  : "bg-red-50 text-red-700"
                }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${active ? "bg-gray-700" : "bg-red-500"
                  }`}
              />
              {active ? "Active" : "Inactive"}
            </span>
          </td>

          <td className="px-4 py-3 text-right">
            <div className="flex items-center justify-end gap-2">
              {canUpdate ? (
                <button
                  type="button"
                  onClick={() => openEditModal(account)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  Edit
                </button>
              ) : null}

              {active && canDelete ? (
                <button
                  type="button"
                  onClick={() => handleDeactivate(account)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:border-red-200 hover:bg-red-50"
                >
                  Deactivate
                </button>
              ) : null}

              {!active && canUpdate ? (
                <button
                  type="button"
                  onClick={() => handleReactivate(account)}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-100"
                >
                  Reactivate
                </button>
              ) : null}

              {!canUpdate && !canDelete ? (
                <span className="text-xs text-gray-400">No actions</span>
              ) : null}
            </div>
          </td>
        </tr>
      );

      if (group && isExpanded && hasChildren) {
        return [row, ...renderAccountRows(children, level + 1)];
      }

      return [row];
    });
  }

  /*
   * Permission loading and denied states.
   */
  if (permissionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
          <p className="mt-3 text-sm text-gray-500">
            Checking your permissions...
          </p>
        </div>
      </div>
    );
  }

  if (permissionError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-bold text-gray-900">
            Unable to verify permissions
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {permissionError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!canView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 p-6">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100">
            <svg
              className="h-7 w-7 text-gray-500"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M5 8V6a5 5 0 0 1 10 0v2h.75A2.25 2.25 0 0 1 18 10.25v6.5A2.25 2.25 0 0 1 15.75 19h-11A2.25 2.25 0 0 1 2.5 16.75v-6.5A2.25 2.25 0 0 1 4.75 8H5Zm1.5 0h7V6a3.5 3.5 0 1 0-7 0v2Z"
                clipRule="evenodd"
              />
            </svg>
          </div>

          <h1 className="mt-4 text-lg font-bold text-gray-900">
            Access Restricted
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            You do not have permission to view the Chart of Accounts.
            Please contact your administrator.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-6 bg-gray-50 p-4 sm:p-6 lg:p-8">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gray-500">
            <span>Finance</span>
            <span>/</span>
            <span>Accounting</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-950">
            Chart of Accounts
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your financial account structure and account hierarchy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Back to Dashboard
          </Link>


          {canCreate ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 3.25a.75.75 0 0 1 .75.75v5.25H16a.75.75 0 0 1 0 1.5h-5.25V16a.75.75 0 0 1-1.5 0v-5.25H4a.75.75 0 0 1 0-1.5h5.25V4a.75.75 0 0 1 .75-.75Z" />
              </svg>
              Add Account
            </button>
          ) : null}
        </div>
      </div>


      {/* Notifications */}
      {error && !modalOpen ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError("")}
            className="font-bold"
          >
            ×
          </button>
        </div>
      ) : null}

      {success ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700">
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="font-bold text-gray-500"
          >
            ×
          </button>
        </div>
      ) : null}

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Accounts",
            value: accounts.length,
            description: "All chart accounts",
          },
          {
            label: "Active Accounts",
            value: activeCount,
            description: "Currently available accounts",
          },
          {
            label: "Group Accounts",
            value: groupCount,
            description: "Parent and category accounts",
          },
          {
            label: "Posting Accounts",
            value: postingCount,
            description: "Individual ledger accounts",
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-gray-500">
              {item.label}
            </p>
            <p className="mt-3 text-3xl font-bold text-gray-950">
              {loading ? "—" : item.value}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      {/* Main table */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Account List
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Browse and manage accounts in hierarchical order.
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <svg
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.5 3a5.5 5.5 0 1 0 3.446 9.786l3.634 3.634a.75.75 0 1 0 1.06-1.06l-3.634-3.634A5.5 5.5 0 0 0 8.5 3ZM4.5 8.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0Z"
                    clipRule="evenodd"
                  />
                </svg>

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or account..."
                  className="h-10 w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-gray-500 focus:ring-2 focus:ring-gray-100"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-gray-500"
              >
                <option value="ALL">All Account Types</option>
                {ACCOUNT_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-10 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 outline-none focus:border-gray-500"
              >
                <option value="ALL">All Status</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-gray-500">
              Showing{" "}
              <span className="font-semibold text-gray-800">
                {filteredAccounts.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-800">
                {accounts.length}
              </span>{" "}
              accounts
            </p>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={expandAll}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Expand All
              </button>

              <button
                type="button"
                onClick={collapseAll}
                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50"
              >
                Collapse All
              </button>

              <button
                type="button"
                onClick={fetchAccounts}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                <svg
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""
                    }`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M15.312 6.343a6.5 6.5 0 0 0-10.624 1.31.75.75 0 1 1-1.376-.596 8 8 0 0 1 13.087-1.615V3.75a.75.75 0 0 1 1.5 0v4h-4a.75.75 0 0 1 0-1.5h1.413ZM4.688 13.657a6.5 6.5 0 0 0 10.624 1.31.75.75 0 1 1 1.376-.596 8 8 0 0 1-13.087 1.615v1.692a.75.75 0 0 1-1.5 0v-4h4a.75.75 0 0 1 0 1.5H4.688Z"
                    clipRule="evenodd"
                  />
                </svg>
                Refresh
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] border-collapse text-left">
            <thead>
              <tr className="bg-gray-50">
                {[
                  "Account Code",
                  "Account Name",
                  "Account Type",
                  "Subtype",
                  "Normal Balance",
                  "Status",
                  "Actions",
                ].map((heading) => (
                  <th
                    key={heading}
                    className={`px-4 py-3 text-xs font-bold uppercase tracking-wider text-gray-500 ${heading === "Actions" ? "text-right" : ""
                      }`}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-gray-200 border-t-black" />
                    <p className="mt-3 text-sm text-gray-500">
                      Loading chart of accounts...
                    </p>
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <p className="text-sm font-semibold text-gray-800">
                      No accounts found
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Try changing your search or filters.
                    </p>
                  </td>
                </tr>
              ) : (
                renderAccountRows(tree)
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-2 border-t border-gray-200 bg-white px-4 py-3 text-xs text-gray-500 sm:flex-row sm:items-center">
          <span>
            Account hierarchy is displayed by account code and parent group.
          </span>
          <span>
            {countAccounts(tree)} visible account
            {countAccounts(tree) === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 sm:px-6">
              <div>
                <h2 className="text-lg font-bold text-gray-950">
                  {editingAccount ? "Edit Account" : "Create Account"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {editingAccount
                    ? "Update account details."
                    : "Add a new account to your chart of accounts."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto p-5 sm:p-6">
                {error ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Account Code <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.accountCode}
                      onChange={(event) =>
                        updateForm("accountCode", event.target.value)
                      }
                      disabled={Boolean(editingAccount)}
                      required
                      maxLength={20}
                      placeholder="e.g. 1110"
                      className="h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100 disabled:bg-gray-100 disabled:text-gray-500"
                    />
                    {editingAccount ? (
                      <p className="mt-1 text-xs text-gray-400">
                        Account code cannot be changed.
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Account Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.accountName}
                      onChange={(event) =>
                        updateForm("accountName", event.target.value)
                      }
                      required
                      maxLength={150}
                      placeholder="Enter account name"
                      className="h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Account Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.accountType}
                      onChange={(event) => {
                        const nextType = event.target.value;

                        setForm((current) => ({
                          ...current,
                          accountType: nextType,
                          parentAccountId: "",
                          isPaymentAccount:
                            nextType === "ASSET"
                              ? current.isPaymentAccount
                              : false,
                          isPurchaseAccount:
                            nextType === "ASSET"
                              ? current.isPurchaseAccount
                              : false,
                        }));
                      }}
                      disabled={Boolean(editingAccount)}
                      className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
                    >
                      {ACCOUNT_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Account Subtype
                    </label>
                    <input
                      type="text"
                      value={form.accountSubtype}
                      onChange={(event) =>
                        updateForm("accountSubtype", event.target.value)
                      }
                      maxLength={100}
                      placeholder="e.g. Current Assets"
                      className="h-11 w-full rounded-xl border border-gray-200 px-3 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Normal Balance <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.normalBalance}
                      onChange={(event) =>
                        updateForm("normalBalance", event.target.value)
                      }
                      disabled={
                        Boolean(editingAccount) &&
                        Boolean(editingAccount.is_system_account)
                      }
                      className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
                    >
                      <option value="DEBIT">Debit</option>
                      <option value="CREDIT">Credit</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                      Parent Account
                    </label>
                    <select
                      value={form.parentAccountId}
                      onChange={(event) =>
                        updateForm("parentAccountId", event.target.value)
                      }
                      disabled={Boolean(editingAccount)}
                      className="h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
                    >
                      <option value="">No Parent (Top Level)</option>
                      {parentOptions.map((account) => (
                        <option
                          key={getAccountId(account)}
                          value={getAccountId(account)}
                        >
                          {getAccountCode(account)} - {getAccountName(account)}
                        </option>
                      ))}
                    </select>
                    {editingAccount ? (
                      <p className="mt-1 text-xs text-gray-400">
                        Parent account cannot be changed here.
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-gray-700">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    placeholder="Optional account description..."
                    className="w-full resize-y rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-500 focus:ring-2 focus:ring-gray-100"
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-gray-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Account Settings
                  </p>

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.isGroup}
                      onChange={(event) => {
                        const checked = event.target.checked;

                        setForm((current) => ({
                          ...current,
                          isGroup: checked,
                          isPaymentAccount: checked
                            ? false
                            : current.isPaymentAccount,
                          isPurchaseAccount: checked
                            ? false
                            : current.isPurchaseAccount,
                        }));
                      }}
                      disabled={Boolean(editingAccount)}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-black disabled:opacity-50"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">
                        Group Account
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Use this account as a parent for other accounts. Group
                        accounts are not intended for direct journal entries.
                      </span>
                    </span>
                  </label>

                  <div className="border-t border-gray-100" />

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.isPaymentAccount}
                      onChange={(event) =>
                        updateForm("isPaymentAccount", event.target.checked)
                      }
                      disabled={
                        form.accountType !== "ASSET" || form.isGroup
                      }
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-black disabled:opacity-50"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">
                        Enable for Sales Payments
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Make this account available when recording customer
                        sales payments. Only non-group Asset accounts can be
                        selected.
                      </span>
                    </span>
                  </label>

                  <div className="border-t border-gray-100" />

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.isPurchaseAccount}
                      onChange={(event) =>
                        updateForm("isPurchaseAccount", event.target.checked)
                      }
                      disabled={
                        form.accountType !== "ASSET" || form.isGroup
                      }
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-black disabled:opacity-50"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">
                        Enable for Purchases
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Make this account available as an inventory or
                        purchase posting account when recording supplier
                        purchases. Only non-group Asset accounts can be
                        selected.
                      </span>
                    </span>
                  </label>

                  <div className="border-t border-gray-100" />

                  <label className="flex cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={form.allowManualJournal}
                      onChange={(event) =>
                        updateForm("allowManualJournal", event.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-black"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">
                        Allow Manual Journal Entries
                      </span>
                      <span className="mt-0.5 block text-xs text-gray-500">
                        Allow this account to be selected in manual journal
                        entries.
                      </span>
                    </span>
                  </label>

                  {editingAccount ? (
                    <>
                      <div className="border-t border-gray-100" />

                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          checked={form.isActive}
                          onChange={(event) =>
                            updateForm("isActive", event.target.checked)
                          }
                          disabled={Boolean(
                            editingAccount.is_system_account
                          )}
                          className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-black disabled:opacity-50"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-gray-800">
                            Active Account
                          </span>
                          <span className="mt-0.5 block text-xs text-gray-500">
                            Inactive accounts cannot be used for new
                            transactions.
                          </span>
                        </span>
                      </label>
                    </>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-gray-200 bg-gray-50 px-5 py-4 sm:flex-row sm:px-6">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-black px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Saving...
                    </>
                  ) : editingAccount ? (
                    "Save Changes"
                  ) : (
                    "Create Account"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}