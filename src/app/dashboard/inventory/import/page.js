
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";

/* -------------------------------------------------------
   COMMON HELPERS
------------------------------------------------------- */

function clean(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeHeader(value) {
  return clean(value)
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
}

function splitLines(value) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function splitValues(value) {
  if (Array.isArray(value)) {
    return value
      .map(String)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return clean(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function getCell(row, aliases) {
  const keys = Object.keys(row);

  for (const alias of aliases) {
    const found = keys.find(
      (key) => normalizeHeader(key) === normalizeHeader(alias)
    );

    if (found !== undefined) return row[found];
  }

  return "";
}

function parsePrice(value) {
  const match = String(value ?? "").match(
    /(?:USD\s*)?\$\s*([\d,]+(?:\.\d{1,2})?)/i
  );

  if (!match) return "";

  return match[1].replace(/,/g, "");
}

function extractImage(value) {
  const match = String(value ?? "").match(/https?:\/\/[^\s,]+/i);

  return match ? match[0].replace(/[)\]]+$/, "") : "";
}

function cleanAttribute(value, label) {
  let result = clean(value);

  if (!result) return "";

  if (label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    result = result.replace(
      new RegExp("^" + escaped + "\\s*", "i"),
      ""
    );
  }

  return result.trim();
}

function extractEmbeddedAttribute(text, label, nextLabels = []) {
  const source = String(text ?? "");
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(escaped + "\\s*", "i"));

  if (!match || match.index === undefined) return "";

  const start = match.index + match[0].length;
  let end = source.length;

  for (const nextLabel of nextLabels) {
    const nextEscaped = nextLabel.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const nextMatch = new RegExp(nextEscaped + "\\s*", "i").exec(
      source.slice(start)
    );

    if (nextMatch && start + nextMatch.index < end) {
      end = start + nextMatch.index;
    }
  }

  return clean(source.slice(start, end));
}

/* -------------------------------------------------------
   NORMAL EXCEL / CSV FORMAT
------------------------------------------------------- */

function normalizeStandardProduct(row) {
  const attributePairs = {};

  for (const [header, value] of Object.entries(row)) {
    const match = String(header)
      .trim()
      .match(/^attribute\s*(\d+)\s*(name|value(?:\(s\))?)$/i);

    if (!match) continue;

    const index = Number(match[1]);

    if (index < 1 || index > 12) continue;

    const type = match[2].toLowerCase().startsWith("name")
      ? "name"
      : "value";

    const entry = attributePairs[`attribute_${index}`] || {};

    entry[type] = clean(value);
    attributePairs[`attribute_${index}`] = entry;
  }

  const attributes = {};

  for (const entry of Object.values(attributePairs)) {
    if (entry.name && entry.value) {
      attributes[entry.name] = entry.value;
    }
  }

  return {
    sku: clean(getCell(row, ["SKU", "Product SKU", "Code"])),
    name: clean(getCell(row, ["Name", "Product Name"])),
    regularPrice: parsePrice(
      getCell(row, [
        "Regular price",
        "Regular Price",
        "Price",
        "regular_price",
      ])
    ),
    description: clean(
      getCell(row, ["Description", "Short description"])
    ),
    brand: clean(getCell(row, ["Brand", "Brands"])),
    category: splitValues(
      getCell(row, ["Categories", "Category"])
    ).join(", "),
    tags: splitValues(getCell(row, ["Tags", "Tag"])),
    imageUrl: extractImage(
      getCell(row, ["Image", "Images", "Image URL", "Image Url"])
    ),
    attributes,
  };
}

/* -------------------------------------------------------
   ARMSTRONG COMBINED RECORD PARSER
------------------------------------------------------- */

function parseCombinedArmstrongRecord(text, sku) {
  const source = String(text ?? "");
  const price = parsePrice(source);

  const priceMatch = source.match(
    /(?:USD\s*)?\$\s*[\d,]+(?:\.\d{1,2})?/i
  );

  let name = source.replace(/^\s*\d{5,}\s*/, "");

  if (priceMatch && priceMatch.index !== undefined) {
    name = name.slice(0, priceMatch.index);
  }

  name = clean(name);

  const imageUrl = extractImage(source);
  const attributes = {};

  const labels = [
    "Season",
    "Vehicle Type",
    "Size",
    "Models",
    "Load Index",
    "Speed Rating",
    "Temperature",
    "Tread-Wear",
    "Traction",
    "Road-Hazard",
    "Mileage Warranty",
  ];

  const season = extractEmbeddedAttribute(source, "Season", labels.slice(1));
  const vehicle = extractEmbeddedAttribute(source, "Vehicle Type", labels.slice(2));
  const size = extractEmbeddedAttribute(source, "Size", labels.slice(3));
  const model = extractEmbeddedAttribute(source, "Models", labels.slice(4));

  const loadIndex =
    source.match(/Load Index\s*(\d{2,3})/i)?.[1] || "";

  const speedRating =
    source.match(/Speed Rating\s*([A-Z]{1,2})/i)?.[1] || "";

  const temperature = extractEmbeddedAttribute(source, "Temperature", labels.slice(7));
  const treadwear = extractEmbeddedAttribute(source, "Tread-Wear", labels.slice(8));
  const traction = extractEmbeddedAttribute(source, "Traction", labels.slice(9));
  const roadHazard = extractEmbeddedAttribute(source, "Road-Hazard", labels.slice(10));
  const mileage = extractEmbeddedAttribute(source, "Mileage Warranty");

  if (season) attributes.Season = season;
  if (vehicle) attributes["Vehicle Type"] = vehicle;
  if (size) attributes.Size = size;
  if (model) attributes.Models = model;
  if (loadIndex) attributes["Load Index"] = loadIndex;
  if (speedRating) attributes["Speed Rating"] = speedRating;
  if (temperature) attributes.Temperature = temperature;
  if (treadwear) attributes["Tread-Wear"] = treadwear;
  if (traction) attributes.Traction = traction;
  if (roadHazard) attributes["Road-Hazard"] = roadHazard;
  if (mileage) attributes["Mileage Warranty"] = mileage;

  return {
    sku,
    name,
    regularPrice: price,
    description: name,
    brand: "ARMSTRONG",
    category: "Tire",
    tags: ["Tire"],
    imageUrl,
    attributes,
  };
}

/* -------------------------------------------------------
   ARMSTRONG WORKBOOK PARSER
------------------------------------------------------- */

function parseArmstrongSheet(sheet, sheetName) {
  const data = sheet["!ref"]
    ? XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: "",
        raw: false,
      })
    : [];

  if (!data.length) return [];

  const firstRow = data[0] || [];
  const skuEntries = splitLines(firstRow[0]);

  if (!skuEntries.length) return [];

  const prices = splitLines(firstRow[1]);
  const imageLines = splitLines(firstRow[4]);

  const seasonValues = splitLines(firstRow[6]);
  const vehicleValues = splitLines(firstRow[8]);
  const sizeValues = splitLines(firstRow[10]);
  const modelValues = splitLines(firstRow[12]);
  const loadSpeedValues = splitLines(firstRow[14]);
  const temperatureValues = splitLines(firstRow[15]);
  const treadwearValues = splitLines(firstRow[17]);
  const tractionValues = splitLines(firstRow[18]);
  const hazardValues = splitLines(firstRow[19]);
  const mileageValues = splitLines(firstRow[20]);

  const products = [];

  for (let index = 0; index < skuEntries.length; index++) {
    const skuLine = skuEntries[index];
    const skuMatch = skuLine.match(/^\s*(\d{5,})\s+(.+)$/);

    if (!skuMatch) continue;

    const sku = skuMatch[1].trim();

    const isCombinedRecord =
      /\$\s*[\d,]+(?:\.\d{1,2})?/.test(skuLine) &&
      /https?:\/\//i.test(skuLine);

    let product;

    if (isCombinedRecord) {
      product = parseCombinedArmstrongRecord(skuLine, sku);
    } else {
      const name = clean(skuMatch[2]);
      const priceLine = prices[index] || "";
      const price = parsePrice(priceLine);

      const description = priceLine
        .replace(
          /^\s*(?:USD\s*)?\$?\s*[\d,]+(?:\.\d{1,2})?\s*/i,
          ""
        )
        .trim();

      const imageUrl = extractImage(
        imageLines[index] || firstRow[4] || ""
      );

      const attributes = {};

      const season = cleanAttribute(seasonValues[index], "Season");
      const vehicle = cleanAttribute(vehicleValues[index], "Vehicle Type");
      const size = cleanAttribute(sizeValues[index], "Size");
      const model = cleanAttribute(modelValues[index], "Models");

      const loadSpeedLine = clean(loadSpeedValues[index]);

      const loadSpeedMatch = loadSpeedLine.match(
        /^\s*(\d{2,3})\s*Speed\s*Rating\s*([A-Z]{1,2})?/i
      );

      const loadIndex = loadSpeedMatch
        ? loadSpeedMatch[1]
        : loadSpeedLine.match(/^\s*(\d{2,3})/)?.[1] || "";

      const speedRating = loadSpeedMatch?.[2] || "";

      const temperature = cleanAttribute(temperatureValues[index], "Temperature");
      const treadwear = cleanAttribute(treadwearValues[index], "Tread-Wear");
      const traction = cleanAttribute(tractionValues[index], "Traction");
      const roadHazard = cleanAttribute(hazardValues[index], "Road-Hazard");
      const mileage = cleanAttribute(mileageValues[index], "Mileage Warranty");

      if (season) attributes.Season = season;
      if (vehicle) attributes["Vehicle Type"] = vehicle;
      if (size) attributes.Size = size;
      if (model) attributes.Models = model;
      if (loadIndex) attributes["Load Index"] = loadIndex;
      if (speedRating) attributes["Speed Rating"] = speedRating;
      if (temperature) attributes.Temperature = temperature;
      if (treadwear) attributes["Tread-Wear"] = treadwear;
      if (traction) attributes.Traction = traction;
      if (roadHazard) attributes["Road-Hazard"] = roadHazard;
      if (mileage) attributes["Mileage Warranty"] = mileage;

      product = {
        sku,
        name,
        regularPrice: price,
        description: description || name,
        brand: "ARMSTRONG",
        category: "Tire",
        tags: ["Tire"],
        imageUrl,
        attributes,
      };
    }

    products.push({
      ...product,
      sourceSheet: sheetName,
    });
  }

  return products;
}

/* -------------------------------------------------------
   DETECT ARMSTRONG WORKBOOK
------------------------------------------------------- */

function isArmstrongWorkbook(workbook) {
  if (workbook.SheetNames.length < 2) return false;

  const sheet = workbook.Sheets[workbook.SheetNames[1]];

  if (!sheet || !sheet["!ref"]) return false;

  const rows = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: "",
    raw: false,
  });

  const firstRow = rows[0] || [];
  const firstCell = clean(firstRow[0]);

  return (
    /^\d{5,}\s+/.test(firstCell) &&
    firstCell.toLowerCase().includes("armstrong")
  );
}

/* -------------------------------------------------------
   MAIN COMPONENT
------------------------------------------------------- */

export default function InventoryImportPage() {
  const router = useRouter();
  const fileInputRef = useRef(null);

  const [permissionLoading, setPermissionLoading] = useState(true);
  const [canViewInventory, setCanViewInventory] = useState(false);
  const [canCreateInventory, setCanCreateInventory] = useState(false);

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [fileError, setFileError] = useState("");
  const [importError, setImportError] = useState("");
  const [importResult, setImportResult] = useState(null);

  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [workbookType, setWorkbookType] = useState("");
  const [showSupportedInfo, setShowSupportedInfo] = useState(false);

  /* -------------------------------------------------------
     LOAD PERMISSIONS
  ------------------------------------------------------- */

  useEffect(() => {
    let active = true;

    async function loadPermissions() {
      try {
        const response = await fetch("/api/permissions/current", {
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load permissions.");
        }

        const permissions = Array.isArray(data.permissions)
          ? data.permissions
          : [];

        const hasPermission = (action) =>
          permissions.some((permission) => {
            const moduleName = String(
              permission.module_key ?? permission.module ?? ""
            ).toLowerCase();

            const permissionAction = String(
              permission.action ?? ""
            ).toLowerCase();

            return (
              moduleName === "inventory" &&
              permissionAction === action
            );
          });

        if (active) {
          setCanViewInventory(hasPermission("view"));
          setCanCreateInventory(hasPermission("create"));
        }
      } catch (error) {
        console.error("Inventory permissions error:", error);

        if (active) {
          setCanViewInventory(false);
          setCanCreateInventory(false);
        }
      } finally {
        if (active) setPermissionLoading(false);
      }
    }

    loadPermissions();

    return () => {
      active = false;
    };
  }, []);

  /* -------------------------------------------------------
     PRICE VALIDATION
  ------------------------------------------------------- */

  const missingPrices = useMemo(
    () =>
      rows.filter((row) => {
        const price = Number(row.regularPrice);

        return (
          !row.regularPrice ||
          !Number.isFinite(price) ||
          price <= 0
        );
      }),
    [rows]
  );

  const validPriceCount = rows.length - missingPrices.length;

  function updatePrice(index, value) {
    if (!canCreateInventory || importing) return;

    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index
          ? { ...row, regularPrice: value }
          : row
      )
    );
  }

  function resetImport() {
    if (reading || importing) return;

    setRows([]);
    setFileName("");
    setFileError("");
    setImportError("");
    setImportResult(null);
    setWorkbookType("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  /* -------------------------------------------------------
     READ PRODUCT FILE
  ------------------------------------------------------- */

  async function handleFile(event) {
    if (!canCreateInventory || reading || importing) {
      event.target.value = "";
      return;
    }

    const file = event.target.files?.[0];

    setRows([]);
    setFileError("");
    setImportError("");
    setImportResult(null);
    setWorkbookType("");
    setFileName("");

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["xlsx", "xls", "csv"].includes(extension)) {
      setFileError(
        "Please select a supported Excel (.xlsx, .xls) or CSV file."
      );
      event.target.value = "";
      return;
    }

    setReading(true);
    setFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();

      const workbook = XLSX.read(buffer, {
        type: "array",
        cellDates: true,
      });

      if (!workbook.SheetNames.length) {
        throw new Error(
          "The selected file does not contain any worksheets."
        );
      }

      let normalizedRows = [];

      if (extension !== "csv" && isArmstrongWorkbook(workbook)) {
        setWorkbookType("Armstrong multi-worksheet workbook");

        for (const sheetName of workbook.SheetNames) {
          if (sheetName === "Table 1") continue;

          const sheet = workbook.Sheets[sheetName];

          if (!sheet) continue;

          normalizedRows.push(
            ...parseArmstrongSheet(sheet, sheetName)
          );
        }
      } else {
        setWorkbookType("Standard Excel / CSV");

        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];

          if (!sheet) continue;

          const sourceRows = XLSX.utils.sheet_to_json(sheet, {
            defval: "",
            raw: false,
          });

          if (!sourceRows.length) continue;

          const products = sourceRows
            .map(normalizeStandardProduct)
            .filter((row) => row.sku || row.name);

          if (products.length) {
            normalizedRows = products;
            break;
          }
        }
      }

      if (!normalizedRows.length) {
        throw new Error(
          "No products were found. The workbook was opened, but no supported product data could be extracted. Please check the column names and worksheet structure."
        );
      }

      const seen = new Set();

      normalizedRows = normalizedRows.filter((row) => {
        const key = String(row.sku || "").trim().toLowerCase();

        if (!key || seen.has(key)) return false;

        seen.add(key);
        return true;
      });

      if (!normalizedRows.length) {
        throw new Error(
          "No products with unique SKUs were found in this file."
        );
      }

      setRows(normalizedRows);
    } catch (error) {
      setFileError(error.message || "Could not read this file.");
    } finally {
      setReading(false);
      event.target.value = "";
    }
  }

  /* -------------------------------------------------------
     IMPORT PRODUCTS
  ------------------------------------------------------- */

  async function handleImport() {
    if (!canCreateInventory) return;
    if (!rows.length || importing || reading) return;

    if (missingPrices.length) {
      setImportError(
        `Please enter a valid USD price for all ${missingPrices.length} product(s) with missing or invalid prices before importing.`
      );
      return;
    }

    setImporting(true);
    setImportError("");
    setImportResult(null);

    try {
      const response = await fetch("/api/inventory/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          rows: rows.map((row) => ({
            ...row,
            regularPrice: String(row.regularPrice).replace(/[$,]/g, ""),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        let details = "";

        if (Array.isArray(data.invalidRows)) {
          details = data.invalidRows
            .slice(0, 15)
            .map((item) => {
              const errors = (item.errors || []).join(", ");

              return `Row ${item.index}, SKU ${item.sku}: ${errors}`;
            })
            .join("\n");
        } else if (Array.isArray(data.duplicateSkus)) {
          details = data.duplicateSkus
            .slice(0, 30)
            .map((sku) => `Duplicate SKU: ${sku}`)
            .join("\n");
        } else if (Array.isArray(data.errors)) {
          details = data.errors
            .slice(0, 15)
            .map((item) => {
              if (typeof item === "string") return item;

              const messages = Array.isArray(item.errors)
                ? item.errors.join(", ")
                : item.message || item.error || "Invalid data";

              return `Row ${item.row ?? "?"}, SKU ${item.sku || "—"}: ${messages}`;
            })
            .join("\n");
        }

        throw new Error(
          [data.message || "Import failed.", details]
            .filter(Boolean)
            .join("\n")
        );
      }

      setImportResult(data);
      setRows([]);
      setFileName("");
      setWorkbookType("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } catch (error) {
      setImportError(error.message || "Import failed.");
    } finally {
      setImporting(false);
    }
  }

  /* -------------------------------------------------------
     COMMON UI CLASSES
  ------------------------------------------------------- */

  const buttonPrimary =
    "inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 disabled:shadow-none";

  const buttonSecondary =
    "inline-flex min-h-10 items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-gray-400 hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-gray-100 disabled:cursor-not-allowed disabled:opacity-50";

  const inputClass =
    "w-32 rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 outline-none transition placeholder:font-normal placeholder:text-gray-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-gray-100";

  /* -------------------------------------------------------
     PERMISSION LOADING
  ------------------------------------------------------- */

  if (permissionLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <h2 className="mt-5 text-base font-bold text-gray-900">
            Checking access
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Please wait while we verify your inventory permissions.
          </p>
        </div>
      </main>
    );
  }

  /* -------------------------------------------------------
     VIEW PERMISSION DENIED
  ------------------------------------------------------- */

  if (!canViewInventory) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-8">
        <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-700">
            403
          </div>

          <h1 className="mt-5 text-xl font-bold text-gray-900">
            Access restricted
          </h1>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            Your account does not have permission to view the Inventory
            module. Contact your administrator if you believe this is
            incorrect.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className={`${buttonPrimary} mt-6 w-full`}
          >
            Return to Dashboard
          </button>
        </section>
      </main>
    );
  }

  /* -------------------------------------------------------
     MAIN PAGE
  ------------------------------------------------------- */

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 text-gray-900 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1500px]">

        {/* PAGE HEADER */}

        <div className="mb-6">
          <button
            type="button"
            onClick={() => router.push("/dashboard/inventory/add")}
            className={buttonSecondary}
          >
            Back to Add Products
          </button>

          <div className="mt-6 flex flex-col justify-between gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                Inventory Management
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-gray-900 md:text-3xl">
                Product Import
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                Import products in bulk using Excel or CSV files. Review
                extracted product information and correct prices before
                adding products to your inventory.
              </p>
            </div>

            {canCreateInventory && (
              <button
                type="button"
                onClick={() => setShowSupportedInfo(true)}
                className={buttonSecondary}
              >
                View Import Guide
              </button>
            )}
          </div>
        </div>

        {/* VIEW-ONLY MESSAGE */}

        {!canCreateInventory && (
          <section className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
            <h2 className="text-sm font-bold text-blue-900">
              View-only access
            </h2>

            <p className="mt-1 text-sm leading-6 text-blue-800">
              You can access this inventory page, but your account does
              not have permission to import or create products. Contact
              your administrator if you need import access.
            </p>
          </section>
        )}

        {/* UPLOAD SECTION */}

        {canCreateInventory && (
          <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 px-5 py-5 md:px-6">
              <h2 className="text-lg font-bold text-gray-900">
                Upload product file
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Choose a file from your computer to begin the import process.
              </p>
            </div>

            <div className="p-5 md:p-6">
              <label
                className={`flex min-h-64 flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${
                  reading || importing
                    ? "cursor-not-allowed border-gray-200 bg-gray-50"
                    : "cursor-pointer border-gray-300 bg-gray-50 hover:border-blue-400 hover:bg-blue-50/40"
                }`}
              >
                <div className="max-w-xl">
                  <h3 className="text-lg font-bold text-gray-900">
                    {reading
                      ? "Reading your file"
                      : "Select an Excel or CSV file"}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    Choose a product workbook from your computer. The
                    system will extract product details for your review.
                  </p>

                  <span className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
                    {reading ? "Processing file..." : "Browse Files"}
                  </span>

                  <p className="mt-4 text-xs font-medium text-gray-500">
                    Supported formats: XLSX, XLS and CSV
                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFile}
                    className="hidden"
                    disabled={reading || importing}
                  />
                </div>
              </label>

              {/* SELECTED FILE */}

              {fileName && (
                <div className="mt-5 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      Selected file
                    </p>

                    <p className="mt-1 break-all text-sm font-semibold text-gray-900">
                      {fileName}
                    </p>

                    {workbookType && (
                      <p className="mt-1 text-xs text-gray-500">
                        Detected format: {workbookType}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                        reading
                          ? "bg-blue-50 text-blue-700"
                          : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {reading ? "Processing" : "File processed"}
                    </span>

                    {!reading && !importing && (
                      <button
                        type="button"
                        onClick={resetImport}
                        className={buttonSecondary}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* READING STATUS */}

              {reading && (
                <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm font-semibold text-blue-800">
                    Reading workbook and extracting product information.
                  </p>

                  <p className="mt-1 text-xs text-blue-700">
                    Please wait. Large workbooks may take a little longer.
                  </p>

                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                    <div className="h-full w-1/3 animate-pulse rounded-full bg-blue-600" />
                  </div>
                </div>
              )}

              {/* FILE ERROR */}

              {fileError && (
                <div
                  role="alert"
                  className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4"
                >
                  <h3 className="text-sm font-bold text-red-800">
                    Unable to read file
                  </h3>

                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-red-700">
                    {fileError}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* IMPORT PREVIEW */}

        {canCreateInventory && rows.length > 0 && (
          <section className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

            {/* PREVIEW HEADER */}

            <div className="flex flex-col justify-between gap-4 border-b border-gray-200 px-5 py-5 md:flex-row md:items-center md:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                  Review and validate
                </p>

                <h2 className="mt-1 text-xl font-bold text-gray-900">
                  Product import preview
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Review the extracted information and correct any
                  missing prices before importing.
                </p>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={
                  importing ||
                  reading ||
                  missingPrices.length > 0
                }
                className={buttonPrimary}
              >
                {importing
                  ? "Importing Products..."
                  : `Import ${rows.length.toLocaleString()} Products`}
              </button>
            </div>

            {/* SUMMARY */}

            <div className="grid grid-cols-1 gap-3 border-b border-gray-200 bg-gray-50 p-5 sm:grid-cols-3 md:px-6">
              <div className="rounded-lg border border-gray-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Total products
                </p>

                <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">
                  {rows.length.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Extracted from your file
                </p>
              </div>

              <div className="rounded-lg border border-emerald-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Valid prices
                </p>

                <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-700">
                  {validPriceCount.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Products ready for pricing validation
                </p>
              </div>

              <div className="rounded-lg border border-amber-200 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Price attention needed
                </p>

                <p className="mt-2 text-2xl font-bold tabular-nums text-amber-700">
                  {missingPrices.length.toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Missing or invalid prices
                </p>
              </div>
            </div>

            {/* IMPORTING STATUS */}

            {importing && (
              <div className="border-b border-blue-200 bg-blue-50 px-5 py-4 md:px-6">
                <p className="text-sm font-semibold text-blue-800">
                  Import is being processed.
                </p>

                <p className="mt-1 text-sm text-blue-700">
                  Please keep this page open until the operation is complete.
                </p>

                <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-blue-600" />
                </div>
              </div>
            )}

            {/* PRICE WARNING */}

            {missingPrices.length > 0 && (
              <div className="border-b border-amber-200 bg-amber-50 px-5 py-4 md:px-6">
                <h3 className="text-sm font-bold text-amber-900">
                  Price information required
                </h3>

                <p className="mt-1 text-sm leading-6 text-amber-800">
                  {missingPrices.length.toLocaleString()} product(s)
                  have a missing or invalid price. Enter a price greater
                  than zero in the table before importing.
                </p>
              </div>
            )}

            {/* TABLE */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead className="sticky top-0 border-b border-gray-200 bg-gray-50">
                  <tr className="text-xs font-bold uppercase tracking-wide text-gray-500">
                    <th className="px-5 py-4">No.</th>
                    <th className="px-5 py-4">SKU</th>
                    <th className="px-5 py-4">Product name</th>
                    <th className="px-5 py-4">Brand</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Price (USD)</th>
                    <th className="px-5 py-4">Attributes</th>
                    <th className="px-5 py-4">Image</th>
                    <th className="px-5 py-4">Worksheet</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {rows.map((row, index) => {
                    const price = Number(row.regularPrice);

                    const hasMissingPrice =
                      !row.regularPrice ||
                      !Number.isFinite(price) ||
                      price <= 0;

                    return (
                      <tr
                        key={`${row.sku}-${index}`}
                        className="transition hover:bg-gray-50"
                      >
                        <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-800">
                          {row.sku || "—"}
                        </td>

                        <td className="max-w-xs px-5 py-4 font-medium text-gray-800">
                          <div className="line-clamp-2">
                            {row.name || "—"}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {row.brand || "—"}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {row.category || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-500">
                              $
                            </span>

                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={row.regularPrice}
                              onChange={(event) =>
                                updatePrice(index, event.target.value)
                              }
                              disabled={importing}
                              className={`${inputClass} ${
                                hasMissingPrice
                                  ? "border-amber-400 bg-amber-50 focus:border-amber-500 focus:ring-amber-100"
                                  : ""
                              }`}
                              placeholder="0.00"
                              aria-label={`Price for ${row.name || row.sku}`}
                            />
                          </div>

                          {hasMissingPrice && (
                            <p className="mt-1.5 text-xs font-semibold text-amber-700">
                              Price required
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span className="inline-flex rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700">
                            {Object.keys(row.attributes || {}).length} fields
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          {row.imageUrl ? (
                            <a
                              href={row.imageUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-blue-600 transition hover:text-blue-800 hover:underline"
                            >
                              View image
                            </a>
                          ) : (
                            <span className="text-gray-400">
                              Not available
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-gray-600">
                          {row.sourceSheet || "Standard"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* TABLE FOOTER */}

            <div className="flex flex-col justify-between gap-2 border-t border-gray-200 bg-gray-50 px-5 py-4 text-xs text-gray-500 sm:flex-row sm:items-center md:px-6">
              <span>
                Showing {rows.length.toLocaleString()} extracted product(s).
              </span>

              <span>
                Prices are editable. Changes are included in the import.
              </span>
            </div>

            {/* FINAL IMPORT ACTION */}

            <div className="flex flex-col gap-4 border-t border-gray-200 p-5 md:flex-row md:items-center md:justify-between md:px-6">
              <div>
                <p className="text-sm font-semibold text-gray-800">
                  {missingPrices.length > 0
                    ? "Some products still need attention."
                    : "Your products are ready for import."}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {missingPrices.length > 0
                    ? `${missingPrices.length.toLocaleString()} price(s) must be corrected.`
                    : `${rows.length.toLocaleString()} product(s) will be submitted.`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={
                  importing ||
                  reading ||
                  missingPrices.length > 0
                }
                className={buttonPrimary}
              >
                {importing
                  ? "Importing Products..."
                  : `Confirm Import (${rows.length.toLocaleString()})`}
              </button>
            </div>
          </section>
        )}

        {/* IMPORT ERROR */}

        {importError && (
          <section
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-red-800">
              Import could not be completed
            </h2>

            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-700">
              {importError}
            </p>

            <p className="mt-3 text-xs text-gray-500">
              Review the error details, correct the relevant information,
              and try again.
            </p>
          </section>
        )}

        {/* IMPORT SUCCESS */}

        {importResult && (
          <section className="mt-6 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
            <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-6">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                Import status
              </p>

              <h2 className="mt-2 text-2xl font-bold text-emerald-900">
                Import completed successfully
              </h2>

              <p className="mt-2 text-sm leading-6 text-emerald-800">
                {importResult.message ||
                  "Your products have been imported successfully."}
              </p>
            </div>

            <div className="p-6">
              <div className="max-w-sm rounded-xl border border-gray-200 bg-gray-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Products imported
                </p>

                <p className="mt-2 text-4xl font-bold tabular-nums text-gray-900">
                  {(importResult.importedCount ?? 0).toLocaleString()}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  Successfully processed by the inventory system
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/inventory")}
                  className={buttonPrimary}
                >
                  Go to Inventory
                </button>

                <button
                  type="button"
                  onClick={resetImport}
                  className={buttonSecondary}
                >
                  Import Another File
                </button>
              </div>
            </div>
          </section>
        )}

        {/* EMPTY STATE */}

        {canCreateInventory &&
          !rows.length &&
          !fileName &&
          !reading &&
          !importResult &&
          !fileError && (
            <div className="mt-6 rounded-xl border border-gray-200 bg-white px-5 py-6 text-center shadow-sm">
              <h2 className="text-base font-bold text-gray-800">
                Ready to import products
              </h2>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-gray-500">
                Select an Excel or CSV file above. Once the file has been
                processed, your extracted products will appear here for
                review.
              </p>
            </div>
          )}
      </div>

      {/* -------------------------------------------------------
         SUPPORTED PRODUCT INFORMATION MODAL
      ------------------------------------------------------- */}

      {showSupportedInfo && canCreateInventory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-3 backdrop-blur-sm sm:p-5"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowSupportedInfo(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="supported-product-title"
            className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
          >
            {/* MODAL HEADER */}

            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-5 sm:px-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                  Import documentation
                </p>

                <h2
                  id="supported-product-title"
                  className="mt-1 text-xl font-bold text-gray-900"
                >
                  Supported Product Information
                </h2>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  Review the supported column names and workbook
                  requirements before uploading your file.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowSupportedInfo(false)}
                className={buttonSecondary}
              >
                Close
              </button>
            </div>

            {/* MODAL CONTENT */}

            <div className="flex-1 space-y-7 overflow-y-auto p-5 sm:p-6">

              {/* STANDARD FIELDS */}

              <section>
                <h3 className="text-sm font-bold text-gray-900">
                  Standard product columns
                </h3>

                <p className="mt-1 text-sm text-gray-500">
                  These column names and their recognized alternatives
                  are supported in standard Excel and CSV files.
                </p>

                <div className="mt-4 overflow-hidden rounded-xl border border-gray-200">
                  {[
                    ["SKU", "Product's unique stock keeping unit."],
                    ["Name", "Product name."],
                    ["Regular price", "Product selling price in USD."],
                    ["Description", "Product description."],
                    ["Brand", "Product brand."],
                    ["Categories", "Product category."],
                    ["Tags", "Comma-separated product tags."],
                    ["Image / Images", "HTTP or HTTPS product image URL."],
                  ].map(([field, description], index) => (
                    <div
                      key={field}
                      className={`grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[160px_1fr] sm:gap-4 ${
                        index !== 7 ? "border-b border-gray-100" : ""
                      }`}
                    >
                      <p className="text-sm font-semibold text-gray-800">
                        {field}
                      </p>

                      <p className="text-sm leading-5 text-gray-600">
                        {description}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* ATTRIBUTES */}

              <section>
                <h3 className="text-sm font-bold text-gray-900">
                  Product attributes
                </h3>

                <p className="mt-1 text-sm leading-6 text-gray-600">
                  Up to 12 attribute name/value pairs are supported.
                  Use the following column names in your spreadsheet.
                </p>

                <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Attribute name
                      </p>

                      <p className="mt-1 break-all rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-gray-800">
                        Attribute 1 name
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Attribute value
                      </p>

                      <p className="mt-1 break-all rounded-lg border border-gray-200 bg-white px-3 py-2 font-mono text-sm font-semibold text-gray-800">
                        Attribute 1 value(s)
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-gray-500">
                    Repeat the same naming pattern for Attribute 2
                    through Attribute 12.
                  </p>
                </div>
              </section>

              {/* ARMSTRONG */}

              <section>
                <h3 className="text-sm font-bold text-gray-900">
                  Armstrong workbook support
                </h3>

                <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <p className="text-sm leading-6 text-blue-900">
                    Armstrong multi-worksheet workbooks are supported.
                    The importer extracts SKU, product name, price,
                    image and available tire specifications from
                    recognized worksheets.
                  </p>

                  <p className="mt-4 text-sm font-semibold text-blue-900">
                    Supported tire attributes
                  </p>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {[
                      "Season",
                      "Vehicle Type",
                      "Size",
                      "Models",
                      "Load Index",
                      "Speed Rating",
                      "Temperature",
                      "Tread-Wear",
                      "Traction",
                      "Road-Hazard",
                      "Mileage Warranty",
                    ].map((item) => (
                      <span
                        key={item}
                        className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              {/* FILE FORMATS */}

              <section>
                <h3 className="text-sm font-bold text-gray-900">
                  Supported file formats
                </h3>

                <div className="mt-3 grid grid-cols-3 gap-3">
                  {[".XLSX", ".XLS", ".CSV"].map((extension) => (
                    <div
                      key={extension}
                      className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-4 text-center"
                    >
                      <p className="text-lg font-extrabold text-blue-600">
                        {extension}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Supported
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* IMPORTANT RULES */}

              <section className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <h3 className="text-sm font-bold text-amber-900">
                  Important import rules
                </h3>

                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-amber-900">
                  <li>SKU and product name are required.</li>
                  <li>Regular price must be greater than zero.</li>
                  <li>Duplicate SKUs within the uploaded file are removed.</li>
                  <li>Image addresses must use HTTP or HTTPS.</li>
                  <li>Missing prices must be corrected before importing.</li>
                  <li>
                    This page does not impose a fixed product-count limit.
                    Actual processing capacity may depend on the server
                    and import API.
                  </li>
                </ul>
              </section>
            </div>

            {/* MODAL FOOTER */}

            <div className="flex justify-end border-t border-gray-200 bg-gray-50 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setShowSupportedInfo(false)}
                className={buttonPrimary}
              >
                Close Guide
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
