"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

/* =========================================================
   HELPERS
========================================================= */

const today = () => {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const dateOffset = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};

const money = (value, currency = "USD") => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value || 0));
  } catch {
    return `USD ${Number(value || 0).toFixed(2)}`;
  }
};

const number = (value) => Number(value || 0).toLocaleString("en-US");

const dateText = (value) => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
};

const escapeHtml = (value) =>
  String(value ?? "—").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });

const inputClass =
  "box-border w-full min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-2 focus:ring-slate-100";

const buttonClass =
  "inline-flex shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const primaryButtonClass =
  "inline-flex shrink-0 items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

const sectionClass =
  "box-border w-full min-w-0 max-w-full rounded-xl border border-slate-200 bg-white shadow-sm";

/* =========================================================
   ACCOUNT REPORT HTML
========================================================= */

function createAccountReportHtml(account, sales) {
  const accountSales = sales || [];

  const totalSales = accountSales.reduce(
    (total, sale) => total + Number(sale.grand_total || 0),
    0
  );

  const invoiceRows = accountSales.length
    ? accountSales
        .map(
          (sale) => `
            <tr>
              <td>${escapeHtml(sale.invoice_number || `#${sale.id}`)}</td>
              <td>${escapeHtml(dateText(sale.sale_date))}</td>
              <td>${escapeHtml(sale.status || "—")}</td>
              <td class="amount">
                ${escapeHtml(money(sale.grand_total, sale.currency))}
              </td>
            </tr>
          `
        )
        .join("")
    : `
        <tr>
          <td colspan="4" class="empty">
            No linked sales invoices found for this account.
          </td>
        </tr>
      `;

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Account Report - ${escapeHtml(account.account_code)}</title>

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            margin: 0;
            padding: 32px;
            background: #f1f5f9;
            color: #0f172a;
            font-family: Arial, Helvetica, sans-serif;
            font-size: 13px;
          }

          .report {
            width: 100%;
            max-width: 1000px;
            margin: 0 auto;
            padding: 35px;
            background: #fff;
            border: 1px solid #e2e8f0;
          }

          .header {
            display: flex;
            justify-content: space-between;
            gap: 20px;
            padding-bottom: 22px;
            border-bottom: 2px solid #0f172a;
          }

          h1 {
            margin: 0;
            font-size: 25px;
          }

          h2 {
            margin: 28px 0 12px;
            font-size: 15px;
          }

          .subtitle {
            margin-top: 7px;
            color: #64748b;
          }

          .report-date {
            text-align: right;
            color: #64748b;
            line-height: 1.7;
          }

          .summary {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 12px;
            margin-top: 22px;
          }

          .summary-card {
            padding: 14px;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
          }

          .summary-card span {
            display: block;
            color: #64748b;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
          }

          .summary-card strong {
            display: block;
            margin-top: 8px;
            font-size: 16px;
            overflow-wrap: anywhere;
          }

          .details {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 10px;
          }

          .detail {
            padding: 12px;
            border-radius: 7px;
            background: #f8fafc;
          }

          .detail span {
            display: block;
            color: #64748b;
            font-size: 10px;
            font-weight: bold;
            text-transform: uppercase;
          }

          .detail strong {
            display: block;
            margin-top: 6px;
            overflow-wrap: anywhere;
          }

          table {
            width: 100%;
            border-collapse: collapse;
          }

          th, td {
            padding: 11px 10px;
            border-bottom: 1px solid #e2e8f0;
            text-align: left;
          }

          th {
            background: #f8fafc;
            color: #475569;
            font-size: 10px;
            text-transform: uppercase;
          }

          .amount {
            text-align: right;
            font-weight: bold;
            white-space: nowrap;
          }

          .empty {
            padding: 25px;
            color: #64748b;
            text-align: center;
          }

          .note {
            margin-top: 24px;
            padding: 14px;
            border: 1px solid #e2e8f0;
            border-radius: 7px;
            background: #f8fafc;
            color: #475569;
            line-height: 1.6;
          }

          .footer {
            margin-top: 28px;
            padding-top: 12px;
            border-top: 1px solid #e2e8f0;
            color: #94a3b8;
            font-size: 10px;
            text-align: center;
          }

          @media (max-width: 650px) {
            body {
              padding: 10px;
            }

            .report {
              padding: 18px;
            }

            .summary {
              grid-template-columns: repeat(2, 1fr);
            }

            .details {
              grid-template-columns: repeat(2, 1fr);
            }
          }

          @media print {
            body {
              padding: 0;
              background: white;
            }

            .report {
              max-width: none;
              padding: 0;
              border: 0;
            }

            @page {
              size: A4;
              margin: 14mm;
            }

            table {
              page-break-inside: auto;
            }

            tr {
              page-break-inside: avoid;
            }
          }
        </style>
      </head>

      <body>
        <main class="report">
          <header class="header">
            <div>
              <h1>Account Activity Report</h1>
              <div class="subtitle">Chart of Accounts</div>
            </div>

            <div class="report-date">
              <strong>Generated</strong><br />
              ${escapeHtml(dateText(new Date()))}
            </div>
          </header>

          <section class="summary">
            <div class="summary-card">
              <span>Account Code</span>
              <strong>${escapeHtml(account.account_code)}</strong>
            </div>

            <div class="summary-card">
              <span>Account Type</span>
              <strong>${escapeHtml(account.account_type)}</strong>
            </div>

            <div class="summary-card">
              <span>Transactions</span>
              <strong>${escapeHtml(number(account.activity?.transaction_count))}</strong>
            </div>

            <div class="summary-card">
              <span>Associated Sales Value</span>
              <strong>${escapeHtml(money(account.activity?.associated_invoice_value))}</strong>
            </div>
          </section>

          <h2>Account Information</h2>

          <section class="details">
            <div class="detail">
              <span>Account Name</span>
              <strong>${escapeHtml(account.account_name)}</strong>
            </div>

            <div class="detail">
              <span>Account Subtype</span>
              <strong>${escapeHtml(account.account_subtype)}</strong>
            </div>

            <div class="detail">
              <span>Normal Balance</span>
              <strong>${escapeHtml(account.normal_balance)}</strong>
            </div>

            <div class="detail">
              <span>Account Status</span>
              <strong>${account.is_active ? "Active" : "Inactive"}</strong>
            </div>

            <div class="detail">
              <span>First Linked Transaction</span>
              <strong>${escapeHtml(dateText(account.activity?.first_transaction))}</strong>
            </div>

            <div class="detail">
              <span>Latest Linked Transaction</span>
              <strong>${escapeHtml(dateText(account.activity?.last_transaction))}</strong>
            </div>
          </section>

          <h2>Linked Sales Invoices</h2>

          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Date</th>
                <th>Status</th>
                <th style="text-align:right">Invoice Value</th>
              </tr>
            </thead>

            <tbody>
              ${invoiceRows}
            </tbody>
          </table>

          <section class="summary" style="grid-template-columns: repeat(2, 1fr)">
            <div class="summary-card">
              <span>Total Linked Invoices</span>
              <strong>${escapeHtml(number(accountSales.length))}</strong>
            </div>

            <div class="summary-card">
              <span>Total Invoice Value</span>
              <strong>${escapeHtml(money(totalSales))}</strong>
            </div>
          </section>

          <div class="note">
            This report displays sales invoices that have this account's ID
            saved as their payment account. It is not a debit/credit ledger
            or a calculated account balance.
          </div>

          <div class="footer">
            Accounting Records · Account Activity Report
          </div>
        </main>
      </body>
    </html>
  `;
}

/* =========================================================
   PDF PRINTING - NO NEW TAB
========================================================= */

function printAccountReport(html) {
  const iframe = document.createElement("iframe");

  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  iframe.style.visibility = "hidden";

  document.body.appendChild(iframe);

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframe.onload = () => {
    try {
      const frameWindow = iframe.contentWindow;

      if (!frameWindow) {
        cleanup();
        alert("Unable to prepare the PDF. Please try again.");
        return;
      }

      frameWindow.onafterprint = cleanup;

      setTimeout(() => {
        frameWindow.focus();
        frameWindow.print();
        setTimeout(cleanup, 3000);
      }, 300);
    } catch {
      cleanup();
      alert("Unable to prepare the PDF. Please try again.");
    }
  };

  const frameDocument = iframe.contentDocument;

  if (!frameDocument) {
    cleanup();
    alert("Unable to prepare the PDF. Please try again.");
    return;
  }

  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();
}

/* =========================================================
   COMPONENTS
========================================================= */

function SummaryCard({ label, value, description, icon }) {
  return (
    <div className="box-border min-w-0 max-w-full rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-slate-300">
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            {label}
          </p>

          <p className="mt-2 break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {value}
          </p>

          {description && (
            <p className="mt-1 break-words text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>

        {icon && (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-bold text-slate-700">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

function SectionTitle({ title, description, action }) {
  return (
    <div className="mb-4 flex min-w-0 flex-col justify-between gap-2 sm:flex-row sm:items-end">
      <div className="min-w-0">
        <h2 className="text-base font-bold text-slate-900">{title}</h2>

        {description && (
          <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
            {description}
          </p>
        )}
      </div>

      {action}
    </div>
  );
}

function Status({ applied }) {
  return applied ? (
    <span className="inline-flex whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
      Applied
    </span>
  ) : (
    <span className="inline-flex whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-600">
      Not Applied
    </span>
  );
}

function AccountStatus({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
        active ? "text-emerald-700" : "text-slate-500"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-slate-400"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}

function ActivityMethodTable({ title, description, rows, methodKey }) {
  return (
    <div className={`${sectionClass} overflow-hidden`}>
      <div className="min-w-0 border-b border-slate-100 px-4 py-4 sm:px-5">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-slate-500">{description}</p>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 py-9 text-center">
          <p className="text-sm font-medium text-slate-500">
            No transactions found
          </p>
        </div>
      ) : (
        <div className="w-full min-w-0 overflow-x-auto">
          <table className="w-full min-w-[430px] text-sm">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Method</th>
                <th className="px-4 py-3 text-right font-bold">Transactions</th>
                <th className="px-4 py-3 text-right font-bold">Amount</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {rows.map((row, index) => (
                <tr key={`${row[methodKey]}-${index}`}>
                  <td className="px-4 py-3 font-semibold text-slate-700">
                    {row[methodKey] || "Not specified"}
                  </td>

                  <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                    {number(row.transaction_count)}
                  </td>

                  <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                    {money(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function DetailField({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg bg-slate-50 p-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </p>

      <p className="mt-1 break-words text-sm font-semibold text-slate-800">
        {value || "—"}
      </p>
    </div>
  );
}

/* =========================================================
   ACCOUNTING RECORDS PAGE
========================================================= */

export default function AccountingRecordsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [accountStatusFilter, setAccountStatusFilter] = useState("ALL");

  const [from, setFrom] = useState(dateOffset(-29));
  const [to, setTo] = useState(today());

  const [selectedAccount, setSelectedAccount] = useState(null);

  // In-app report preview state
  const [reportHtml, setReportHtml] = useState("");
  const [showReportPreview, setShowReportPreview] = useState(false);

  const previewFrameRef = useRef(null);

  /* =========================================================
     FETCH ACCOUNTING RECORDS
  ========================================================= */

  const loadRecords = useCallback(
    async (signal) => {
      try {
        setLoading(true);
        setError("");

        const params = new URLSearchParams();

        if (from) params.set("from", from);
        if (to) params.set("to", to);

        const response = await fetch(
          `/api/accounting/records?${params.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load accounting records."
          );
        }

        setData(result);
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load accounting records.");
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [from, to]
  );

  useEffect(() => {
  const controller = new AbortController();

  Promise.resolve().then(() => {
    if (!controller.signal.aborted) {
      loadRecords(controller.signal);
    }
  });

  return () => controller.abort();
}, [loadRecords]);

  /* =========================================================
     ESCAPE KEY FOR MODALS
  ========================================================= */

  useEffect(() => {
    if (!selectedAccount && !showReportPreview) return;

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        if (showReportPreview) {
          setShowReportPreview(false);
        } else {
          setSelectedAccount(null);
        }
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [selectedAccount, showReportPreview]);

  /* =========================================================
     REPORT ACTIONS
  ========================================================= */

  const openReportPreview = (account, sales) => {
    const html = createAccountReportHtml(account, sales);
    setReportHtml(html);
    setShowReportPreview(true);
  };

  const downloadAccountReport = (account, sales) => {
    const html = createAccountReportHtml(account, sales);
    printAccountReport(html);
  };

  const printPreviewReport = () => {
    if (!reportHtml) return;
    printAccountReport(reportHtml);
  };

  /* =========================================================
     DATA
  ========================================================= */

  const accounts = data?.accounts || [];
  const summary = data?.summary || {};
  const unallocated = data?.unallocated_activity || {};
  const salesTransactions = data?.sales_transactions || [];

  /* =========================================================
     FILTER ACCOUNTS
  ========================================================= */

  const filteredAccounts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return accounts.filter((account) => {
      const matchesSearch =
        !term ||
        String(account.account_code || "").toLowerCase().includes(term) ||
        String(account.account_name || "").toLowerCase().includes(term) ||
        String(account.account_type || "").toLowerCase().includes(term) ||
        String(account.account_subtype || "").toLowerCase().includes(term);

      const matchesActivity =
        statusFilter === "ALL" ||
        (statusFilter === "APPLIED" && account.activity?.applied) ||
        (statusFilter === "UNUSED" && !account.activity?.applied);

      const matchesType =
        typeFilter === "ALL" || account.account_type === typeFilter;

      const matchesAccountStatus =
        accountStatusFilter === "ALL" ||
        (accountStatusFilter === "ACTIVE" && account.is_active) ||
        (accountStatusFilter === "INACTIVE" && !account.is_active);

      return (
        matchesSearch &&
        matchesActivity &&
        matchesType &&
        matchesAccountStatus
      );
    });
  }, [accounts, search, statusFilter, typeFilter, accountStatusFilter]);

  /* =========================================================
     SELECTED ACCOUNT SALES
  ========================================================= */

  const selectedAccountSales = useMemo(() => {
    if (!selectedAccount) return [];

    return salesTransactions.filter(
      (sale) => String(sale.account_id) === String(selectedAccount.id)
    );
  }, [selectedAccount, salesTransactions]);

  /* =========================================================
     DATE PRESETS
  ========================================================= */

  const applyPreset = (preset) => {
    const year = new Date().getFullYear();

    if (preset === "TODAY") {
      setFrom(today());
      setTo(today());
    } else if (preset === "YESTERDAY") {
      setFrom(dateOffset(-1));
      setTo(dateOffset(-1));
    } else if (preset === "7") {
      setFrom(dateOffset(-6));
      setTo(today());
    } else if (preset === "30") {
      setFrom(dateOffset(-29));
      setTo(today());
    } else if (preset === "3M") {
      setFrom(dateOffset(-89));
      setTo(today());
    } else if (preset === "6M") {
      setFrom(dateOffset(-182));
      setTo(today());
    } else if (preset === "12M") {
      setFrom(dateOffset(-364));
      setTo(today());
    } else if (preset === "THIS_YEAR") {
      setFrom(`${year}-01-01`);
      setTo(today());
    } else if (preset === "PREVIOUS_YEAR") {
      setFrom(`${year - 1}-01-01`);
      setTo(`${year - 1}-12-31`);
    } else if (preset === "ALL") {
      setFrom("");
      setTo("");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setTypeFilter("ALL");
    setAccountStatusFilter("ALL");
    setFrom("");
    setTo("");
    setSelectedAccount(null);
  };

  const datePresets = [
    ["Today", "TODAY"],
    ["Yesterday", "YESTERDAY"],
    ["7 days", "7"],
    ["30 days", "30"],
    ["3 months", "3M"],
    ["6 months", "6M"],
    ["12 months", "12M"],
    ["This year", "THIS_YEAR"],
    ["Previous year", "PREVIOUS_YEAR"],
    ["All time", "ALL"],
  ];

  /* =========================================================
     LOADING SCREEN
  ========================================================= */

  if (loading && !data) {
    return (
      <div className="box-border flex min-h-[50vh] w-full min-w-0 max-w-full items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-[3px] border-slate-200 border-t-slate-900" />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Loading accounting records...
          </p>
        </div>
      </div>
    );
  }

  /* =========================================================
     ERROR SCREEN
  ========================================================= */

  if (error && !data) {
    return (
      <div className="box-border w-full min-w-0 max-w-full px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-red-200 bg-white p-5 sm:p-7">
          <h2 className="font-bold text-red-700">
            Unable to load accounting records
          </h2>

          <p className="mt-2 break-words text-sm text-slate-600">{error}</p>

          <button
            type="button"
            onClick={() => loadRecords()}
            disabled={loading}
            className={`${primaryButtonClass} mt-5`}
          >
            {loading ? "Loading..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  /* =========================================================
     MAIN PAGE
  ========================================================= */

  return (
    <main className="box-border w-full min-w-0 max-w-full space-y-5 overflow-x-clip px-4 pb-8 pt-5 sm:px-6 lg:px-8">
      {/* PAGE HEADER */}

      <header className="w-full min-w-0 border-b border-slate-200 pb-5">
        <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <Link href="/dashboard" className="transition hover:text-slate-900">
                Dashboard
              </Link>

              <span className="text-slate-300">/</span>

              <Link
                href="/dashboard/chart-of-accounts"
                className="transition hover:text-slate-900"
              >
                Chart of Accounts
              </Link>

              <span className="text-slate-300">/</span>

              <span className="font-semibold text-slate-800">
                Accounting Records
              </span>
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-lg font-bold text-white">
                A
              </div>

              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Accounting Records
                </h1>

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                  Account activity and transaction overview
                </p>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadRecords()}
              disabled={loading}
              className={buttonClass}
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>

            <Link
              href="/dashboard/chart-of-accounts"
              className={primaryButtonClass}
            >
              Back to Chart of Accounts
            </Link>
          </div>
        </div>
      </header>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex min-w-0 items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="min-w-0 break-words">{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            className="shrink-0 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* DATE FILTERS */}

      <section className={`${sectionClass} p-4 sm:p-5`}>
        <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-slate-900">Report Period</h2>
            <p className="mt-1 text-xs text-slate-500">
              Filter accounting activity by transaction date.
            </p>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className={buttonClass}
          >
            Clear all filters
          </button>
        </div>

        <div className="mt-4 flex min-w-0 flex-wrap gap-2">
          {datePresets.map(([label, value]) => {
            const year = new Date().getFullYear();

            const active =
              (value === "ALL" && !from && !to) ||
              (value === "TODAY" && from === today() && to === today()) ||
              (value === "YESTERDAY" &&
                from === dateOffset(-1) &&
                to === dateOffset(-1)) ||
              (value === "7" && from === dateOffset(-6) && to === today()) ||
              (value === "30" && from === dateOffset(-29) && to === today()) ||
              (value === "3M" && from === dateOffset(-89) && to === today()) ||
              (value === "6M" && from === dateOffset(-182) && to === today()) ||
              (value === "12M" && from === dateOffset(-364) && to === today()) ||
              (value === "THIS_YEAR" &&
                from === `${year}-01-01` &&
                to === today()) ||
              (value === "PREVIOUS_YEAR" &&
                from === `${year - 1}-01-01` &&
                to === `${year - 1}-12-31`);

            return (
              <button
                key={value}
                type="button"
                onClick={() => applyPreset(value)}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:max-w-2xl">
          <label className="min-w-0 text-xs font-semibold text-slate-600">
            From date
            <input
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setFrom(event.target.value)}
              className={`${inputClass} mt-1.5`}
            />
          </label>

          <label className="min-w-0 text-xs font-semibold text-slate-600">
            To date
            <input
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setTo(event.target.value)}
              className={`${inputClass} mt-1.5`}
            />
          </label>
        </div>
      </section>

      {/* COA SUMMARY */}

      <section className="w-full min-w-0">
        <SectionTitle
          title="Chart of Accounts Summary"
          description="Overview of all accounts, including inactive and unused accounts."
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Total Accounts"
            value={number(summary.total_accounts)}
            description="All registered COA accounts"
            icon="COA"
          />

          <SummaryCard
            label="Active Accounts"
            value={number(summary.active_accounts)}
            description="Currently active accounts"
            icon="A"
          />

          <SummaryCard
            label="Applied Accounts"
            value={number(summary.applied_accounts)}
            description="Accounts linked to completed sales"
            icon="✓"
          />

          <SummaryCard
            label="Not Applied"
            value={number(summary.unused_accounts)}
            description="No linked sales activity"
            icon="—"
          />
        </div>
      </section>

      {/* TRANSACTION OVERVIEW */}

      <section className="w-full min-w-0">
        <SectionTitle
          title="Transaction Overview"
          description="Totals calculated from your existing business transaction records."
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Sales Invoice Value"
            value={money(summary.sales?.linked_invoice_value)}
            description={`${number(summary.sales?.linked_invoice_count)} linked completed invoices`}
          />

          <SummaryCard
            label="Purchase Value"
            value={money(summary.purchases?.purchase_total)}
            description={`${number(summary.purchases?.transaction_count)} confirmed purchases`}
          />

          <SummaryCard
            label="Supplier Payments"
            value={money(summary.supplier_payments?.payment_total)}
            description={`${number(summary.supplier_payments?.transaction_count)} recorded payments`}
          />

          <SummaryCard
            label="Sales Returns"
            value={money(summary.sales_returns?.refund_total)}
            description={`${number(summary.sales_returns?.transaction_count)} completed returns`}
          />
        </div>
      </section>

      {/* ACCOUNT TABLE */}

      <section className={`${sectionClass} overflow-hidden`}>
        <div className="min-w-0 border-b border-slate-200 p-4 sm:p-5">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex min-w-0 flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900">
                  Chart of Accounts Activity
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Click an account code to view its details, preview or download its report.
                </p>
              </div>

              <span className="w-fit shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                {number(filteredAccounts.length)} / {number(accounts.length)} accounts
              </span>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search code, name or type..."
                className={inputClass}
              />

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className={inputClass}
              >
                <option value="ALL">All account types</option>
                <option value="ASSET">Assets</option>
                <option value="LIABILITY">Liabilities</option>
                <option value="EQUITY">Equity</option>
                <option value="REVENUE">Revenue</option>
                <option value="EXPENSE">Expenses</option>
              </select>

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className={inputClass}
              >
                <option value="ALL">All activity</option>
                <option value="APPLIED">Applied</option>
                <option value="UNUSED">Not Applied</option>
              </select>

              <select
                value={accountStatusFilter}
                onChange={(event) => setAccountStatusFilter(event.target.value)}
                className={inputClass}
              >
                <option value="ALL">All account statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        <div className="w-full min-w-0 max-w-full overflow-x-auto">
          <table className="w-full min-w-[950px] text-sm">
            <thead className="bg-slate-50">
              <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 text-left font-bold sm:px-5">
                  Account Code
                </th>
                <th className="px-4 py-3 text-left font-bold">Account Name</th>
                <th className="px-4 py-3 text-left font-bold">Type</th>
                <th className="px-4 py-3 text-left font-bold">Normal Balance</th>
                <th className="px-4 py-3 text-right font-bold">Transactions</th>
                <th className="px-4 py-3 text-right font-bold">
                  Associated Sales Value
                </th>
                <th className="px-4 py-3 text-center font-bold">Activity</th>
                <th className="px-4 py-3 text-center font-bold">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredAccounts.map((account) => (
                <tr key={account.id} className="transition hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3.5 font-bold sm:px-5">
                    <button
                      type="button"
                      onClick={() => setSelectedAccount(account)}
                      className="rounded font-bold text-blue-700 underline decoration-blue-200 underline-offset-4 transition hover:text-blue-900 hover:decoration-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-300"
                      title="Open account details"
                    >
                      {account.account_code}
                    </button>
                  </td>

                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-slate-800">
                      {account.account_name}
                    </p>

                    {account.account_subtype && (
                      <p className="mt-1 text-[11px] text-slate-400">
                        {account.account_subtype}
                      </p>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                    {account.account_type}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                    {account.normal_balance || "—"}
                  </td>

                  <td className="px-4 py-3.5 text-right tabular-nums text-slate-700">
                    {number(account.activity?.transaction_count)}
                  </td>

                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                    {money(account.activity?.associated_invoice_value)}
                  </td>

                  <td className="px-4 py-3.5 text-center">
                    <Status applied={account.activity?.applied} />
                  </td>

                  <td className="px-4 py-3.5 text-center">
                    <AccountStatus active={account.is_active} />
                  </td>
                </tr>
              ))}

              {filteredAccounts.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <p className="text-sm font-semibold text-slate-600">
                      No accounts found
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Try changing your search or filters.
                    </p>

                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("ALL");
                        setTypeFilter("ALL");
                        setAccountStatusFilter("ALL");
                      }}
                      className="mt-3 text-xs font-bold text-slate-900 underline"
                    >
                      Reset table filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-5">
          <span>
            Showing {number(filteredAccounts.length)} of {number(accounts.length)} accounts
          </span>

          <span>Click an account code to open details</span>
        </div>
      </section>

      {/* PURCHASE ACTIVITY */}

      <section className="w-full min-w-0">
        <SectionTitle
          title="Purchase Activity"
          description="Confirmed purchase invoices and supplier payment position."
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Purchase Subtotal"
            value={money(summary.purchases?.subtotal)}
          />

          <SummaryCard
            label="Purchase Discounts"
            value={money(summary.purchases?.discount_total)}
          />

          <SummaryCard
            label="Purchase Tax"
            value={money(summary.purchases?.tax_total)}
          />

          <SummaryCard
            label="Outstanding Supplier Balance"
            value={money(summary.purchases?.balance_due)}
          />
        </div>
      </section>

      {/* UNALLOCATED ACTIVITY */}

      <section className="w-full min-w-0">
        <SectionTitle
          title="Transactions Without COA Account Mapping"
          description="Payment and refund methods are shown as saved in the transaction records. They are not treated as COA account references."
        />

        <div className="grid min-w-0 grid-cols-1 gap-3 xl:grid-cols-2">
          <ActivityMethodTable
            title="Supplier Payment Methods"
            description="Supplier payments grouped by their recorded payment method."
            rows={unallocated.supplier_payment_methods || []}
            methodKey="payment_method"
          />

          <ActivityMethodTable
            title="Sales Return Refund Methods"
            description="Completed sales returns grouped by their recorded refund method."
            rows={unallocated.sales_return_methods || []}
            methodKey="refund_method"
          />
        </div>
      </section>

      {/* UNLINKED SALES */}

      <section className={`${sectionClass} p-4 sm:p-5`}>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">
            Sales Without COA Account Mapping
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Completed sales invoices without a saved payment account.
          </p>
        </div>

        <div className="mt-4 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <SummaryCard
            label="Unlinked Sales Invoices"
            value={number(summary.unlinked_sales?.transaction_count)}
            icon="#"
          />

          <SummaryCard
            label="Unlinked Invoice Value"
            value={money(summary.unlinked_sales?.amount)}
            icon="$"
          />
        </div>
      </section>

      {/* ACCOUNTING INFORMATION */}

      <section className="w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-sm font-bold text-slate-700">
            i
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">
              Accounting Data Integrity
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Important information about how this report interprets your existing records.
            </p>
          </div>
        </div>

        <ul className="mt-4 grid min-w-0 grid-cols-1 gap-3 text-xs leading-5 text-slate-600 lg:grid-cols-2">
          <li className="rounded-lg border border-slate-200 bg-white p-3">
            Sales activity is associated with
            <strong> inventory_sales.payment_account_id</strong>.
          </li>

          <li className="rounded-lg border border-slate-200 bg-white p-3">
            Associated sales invoice value does not necessarily represent
            cash received or the actual account balance.
          </li>

          <li className="rounded-lg border border-slate-200 bg-white p-3">
            Purchase invoices and supplier payments do not currently store
            individual COA account IDs.
          </li>

          <li className="rounded-lg border border-slate-200 bg-white p-3">
            Sales return refund methods are labels, not COA account references.
          </li>

          <li className="rounded-lg border border-slate-200 bg-white p-3">
            This report does not calculate debit/credit balances, profit,
            or a general ledger.
          </li>

          <li className="rounded-lg border border-slate-200 bg-white p-3">
            This page is read-only. It does not create journal entries,
            ledger postings, or separate accounting records.
          </li>
        </ul>
      </section>

      {/* ACCOUNT DETAILS MODAL */}

      {selectedAccount && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overflow-x-hidden bg-slate-950/60 p-2 backdrop-blur-[2px] sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedAccount(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-detail-title"
            className="my-auto flex max-h-[94vh] w-full min-w-0 max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-sm font-bold text-white">
                  COA
                </div>

                <div className="min-w-0">
                  <h2
                    id="account-detail-title"
                    className="text-base font-bold text-slate-900 sm:text-lg"
                  >
                    Account Activity
                  </h2>

                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {selectedAccount.account_code} · {selectedAccount.account_name}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close account details"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 min-w-0 flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
              <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SummaryCard
                  label="Account Code"
                  value={selectedAccount.account_code}
                />

                <SummaryCard
                  label="Account Type"
                  value={selectedAccount.account_type}
                />

                <SummaryCard
                  label="Transactions"
                  value={number(selectedAccount.activity?.transaction_count)}
                />

                <SummaryCard
                  label="Associated Sales Value"
                  value={money(selectedAccount.activity?.associated_invoice_value)}
                />
              </div>

              <div className="min-w-0 rounded-xl border border-slate-200 p-4">
                <h3 className="text-sm font-bold text-slate-900">
                  Account Information
                </h3>

                <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  <DetailField
                    label="Account Name"
                    value={selectedAccount.account_name}
                  />

                  <DetailField
                    label="Account Subtype"
                    value={selectedAccount.account_subtype}
                  />

                  <DetailField
                    label="Normal Balance"
                    value={selectedAccount.normal_balance}
                  />

                  <DetailField
                    label="Account Status"
                    value={selectedAccount.is_active ? "Active" : "Inactive"}
                  />

                  <DetailField
                    label="First Linked Transaction"
                    value={dateText(selectedAccount.activity?.first_transaction)}
                  />

                  <DetailField
                    label="Latest Linked Transaction"
                    value={dateText(selectedAccount.activity?.last_transaction)}
                  />
                </div>
              </div>

              <div className="min-w-0">
                <div className="mb-3 flex min-w-0 flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">
                      Linked Sales Invoices
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Invoices associated with this COA account.
                    </p>
                  </div>

                  <span className="w-fit shrink-0 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                    {number(selectedAccountSales.length)} invoices
                  </span>
                </div>

                <div className="w-full min-w-0 max-w-full overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full min-w-[620px] text-sm">
                    <thead className="bg-slate-50">
                      <tr className="text-[10px] uppercase tracking-wider text-slate-500">
                        <th className="px-4 py-3 text-left font-bold">
                          Invoice #
                        </th>

                        <th className="px-4 py-3 text-left font-bold">Date</th>
                        <th className="px-4 py-3 text-left font-bold">Status</th>

                        <th className="px-4 py-3 text-right font-bold">
                          Invoice Value
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {selectedAccountSales.map((sale) => (
                        <tr key={sale.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {sale.invoice_number || `#${sale.id}`}
                          </td>

                          <td className="px-4 py-3 text-slate-600">
                            {dateText(sale.sale_date)}
                          </td>

                          <td className="px-4 py-3">
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                              {sale.status}
                            </span>
                          </td>

                          <td className="px-4 py-3 text-right font-bold tabular-nums text-slate-900">
                            {money(sale.grand_total, sale.currency)}
                          </td>
                        </tr>
                      ))}

                      {selectedAccountSales.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-10 text-center text-sm text-slate-500"
                          >
                            No linked sales invoices for this account
                            in the selected date range.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs leading-5 text-slate-600">
                  This account detail displays only sales invoices that
                  have this account&apos;s ID saved as their payment account.
                  It is not a debit/credit ledger or a calculated account
                  balance.
                </p>
              </div>
            </div>

            {/* MODAL FOOTER */}

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openReportPreview(selectedAccount, selectedAccountSales)
                  }
                  className={buttonClass}
                >
                  Preview
                </button>

                <button
                  type="button"
                  onClick={() =>
                    downloadAccountReport(selectedAccount, selectedAccountSales)
                  }
                  className={primaryButtonClass}
                >
                  Download PDF
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedAccount(null)}
                className={buttonClass}
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REPORT PREVIEW MODAL - SAME PAGE */}

      {showReportPreview && reportHtml && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-slate-950/70 p-2 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowReportPreview(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-preview-title"
            className="flex h-[96vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
              <div>
                <h2
                  id="report-preview-title"
                  className="text-base font-bold text-slate-900"
                >
                  Account Report Preview
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Preview your report before saving it as a PDF.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={printPreviewReport}
                  className={primaryButtonClass}
                >
                  Download PDF
                </button>

                <button
                  type="button"
                  onClick={() => setShowReportPreview(false)}
                  className={buttonClass}
                >
                  Close Preview
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 bg-slate-100 p-2 sm:p-4">
              <iframe
                ref={previewFrameRef}
                title="Account report preview"
                srcDoc={reportHtml}
                className="h-full w-full rounded-lg border border-slate-200 bg-white"
                sandbox="allow-same-origin"
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}