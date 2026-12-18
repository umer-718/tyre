
"use client";

import { useMemo, useState } from "react";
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
      .map((v) => v.trim())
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
  const match = String(value ?? "").match(
    /https?:\/\/[^\s,]+/i
  );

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

  const match = source.match(
    new RegExp(escaped + "\\s*", "i")
  );

  if (!match || match.index === undefined) return "";

  const start = match.index + match[0].length;
  let end = source.length;

  for (const nextLabel of nextLabels) {
    const nextEscaped = nextLabel.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const nextMatch = new RegExp(
      nextEscaped + "\\s*",
      "i"
    ).exec(source.slice(start));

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
    const match = String(header).trim().match(
      /^attribute\s*(\d+)\s*(name|value(?:\(s\))?)$/i
    );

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

  const season = extractEmbeddedAttribute(
    source,
    "Season",
    labels.slice(1)
  );

  const vehicle = extractEmbeddedAttribute(
    source,
    "Vehicle Type",
    labels.slice(2)
  );

  const size = extractEmbeddedAttribute(
    source,
    "Size",
    labels.slice(3)
  );

  const model = extractEmbeddedAttribute(
    source,
    "Models",
    labels.slice(4)
  );

  const loadIndex =
    source.match(/Load Index\s*(\d{2,3})/i)?.[1] || "";

  const speedRating =
    source.match(/Speed Rating\s*([A-Z]{1,2})/i)?.[1] || "";

  const temperature = extractEmbeddedAttribute(
    source,
    "Temperature",
    labels.slice(7)
  );

  const treadwear = extractEmbeddedAttribute(
    source,
    "Tread-Wear",
    labels.slice(8)
  );

  const traction = extractEmbeddedAttribute(
    source,
    "Traction",
    labels.slice(9)
  );

  const roadHazard = extractEmbeddedAttribute(
    source,
    "Road-Hazard",
    labels.slice(10)
  );

  const mileage = extractEmbeddedAttribute(
    source,
    "Mileage Warranty"
  );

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

      const season = cleanAttribute(
        seasonValues[index],
        "Season"
      );

      const vehicle = cleanAttribute(
        vehicleValues[index],
        "Vehicle Type"
      );

      const size = cleanAttribute(
        sizeValues[index],
        "Size"
      );

      const model = cleanAttribute(
        modelValues[index],
        "Models"
      );

      const loadSpeedLine = clean(loadSpeedValues[index]);

      const loadSpeedMatch = loadSpeedLine.match(
        /^\s*(\d{2,3})\s*Speed\s*Rating\s*([A-Z]{1,2})?/i
      );

      const loadIndex = loadSpeedMatch
        ? loadSpeedMatch[1]
        : loadSpeedLine.match(/^\s*(\d{2,3})/)?.[1] || "";

      const speedRating = loadSpeedMatch?.[2] || "";

      const temperature = cleanAttribute(
        temperatureValues[index],
        "Temperature"
      );

      const treadwear = cleanAttribute(
        treadwearValues[index],
        "Tread-Wear"
      );

      const traction = cleanAttribute(
        tractionValues[index],
        "Traction"
      );

      const roadHazard = cleanAttribute(
        hazardValues[index],
        "Road-Hazard"
      );

      const mileage = cleanAttribute(
        mileageValues[index],
        "Mileage Warranty"
      );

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

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState([]);
  const [fileError, setFileError] = useState("");
  const [importError, setImportError] = useState("");
  const [importResult, setImportResult] = useState(null);
  const [reading, setReading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [workbookType, setWorkbookType] = useState("");

  const missingPrices = useMemo(
    () =>
      rows.filter(
        (row) =>
          !row.regularPrice ||
          !Number.isFinite(Number(row.regularPrice)) ||
          Number(row.regularPrice) <= 0
      ),
    [rows]
  );

  function updatePrice(index, value) {
    setRows((current) =>
      current.map((row, i) =>
        i === index
          ? { ...row, regularPrice: value }
          : row
      )
    );
  }

  async function handleFile(event) {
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
        "Please select an Excel (.xlsx, .xls) or CSV file."
      );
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

      if (
        extension !== "csv" &&
        isArmstrongWorkbook(workbook)
      ) {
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
          "No products were found. The workbook was opened, but no supported product data could be extracted."
        );
      }

      // Remove duplicate SKUs inside the uploaded file.
      const seen = new Set();

      normalizedRows = normalizedRows.filter((row) => {
        const key = row.sku.toLowerCase();

        if (!key || seen.has(key)) return false;

        seen.add(key);
        return true;
      });

      // No fixed product-count limit.
      setRows(normalizedRows);
    } catch (error) {
      setFileError(
        error.message || "Could not read this file."
      );
    } finally {
      setReading(false);
      event.target.value = "";
    }
  }

  async function handleImport() {
    if (!rows.length || importing) return;

    if (missingPrices.length) {
      setImportError(
        `Please enter a valid USD price for all ${missingPrices.length} product(s) with missing prices before importing.`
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
            regularPrice: String(row.regularPrice).replace(
              /[$,]/g,
              ""
            ),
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
            .map((item) =>
              typeof item === "string"
                ? item
                : `Row ${item.row ?? "?"}: ${
                    item.message ?? item.error ?? "Invalid data"
                  }`
            )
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
    } catch (error) {
      setImportError(
        error.message || "Import failed."
      );
    } finally {
      setImporting(false);
    }
  }

  const inputClass =
    "w-28 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100";

  const buttonClass =
    "inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 md:px-8 md:py-9">
      <div className="mx-auto max-w-7xl">

        {/* PAGE HEADER */}

<div className="mb-8 overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-6 py-8 shadow-xl md:px-9 md:py-10">
  <div className="mb-7">
    <button
      type="button"
      onClick={() =>
        router.push("/dashboard/inventory/add")
      }
      className="inline-flex items-center justify-center rounded-xl border border-blue-500 bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:border-blue-400 hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-400/30"
    >
      Back to Add Products
    </button>
  </div>

  <div>
    <p className="mb-3 inline-flex rounded-full border border-blue-400/30 bg-blue-400/10 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-blue-300">
      Inventory Management
    </p>

    <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
      Import Products
    </h1>

    <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300 md:text-base">
      Upload your product spreadsheet, review extracted
      information, correct missing prices, and import
      products into your inventory.
    </p>
  </div>
</div>

        {/* SUMMARY */}

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Products extracted
            </p>
            <p className="mt-2 text-3xl font-bold text-slate-900">
              {rows.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Ready for review
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Prices requiring attention
            </p>
            <p className="mt-2 text-3xl font-bold text-amber-600">
              {missingPrices.length}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Products with missing or invalid prices
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              File format
            </p>
            <p className="mt-2 text-lg font-bold text-slate-900">
              {workbookType || "Not selected"}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Detected spreadsheet structure
            </p>
          </div>
        </div>

        {/* UPLOAD SECTION */}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-5 md:px-7">
            <h2 className="text-lg font-bold text-slate-900">
              Upload Product File
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Select an Excel workbook or CSV file from your computer.
            </p>
          </div>

          <div className="p-5 md:p-7">
            <label className="group flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-5 py-10 text-center transition hover:border-blue-400 hover:bg-blue-50">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-blue-100 transition group-hover:scale-105">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-8 w-8"
                  stroke="currentColor"
                  strokeWidth="1.7"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 16V4m0 0L7 9m5-5 5 5M4 16.5v2A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-2"
                  />
                </svg>
              </div>

              <span className="text-base font-bold text-slate-800">
                {reading
                  ? "Reading your file..."
                  : "Choose an Excel or CSV file"}
              </span>

              <span className="mt-2 text-sm text-slate-500">
                Click here to browse your computer
              </span>

              <span className="mt-4 rounded-lg border border-blue-200 bg-white px-4 py-2 text-xs font-semibold text-blue-700 shadow-sm">
                Browse Files
              </span>

              <span className="mt-4 text-xs text-slate-400">
                Supported: XLSX, XLS, CSV
              </span>

              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFile}
                className="hidden"
                disabled={reading || importing}
              />
            </label>

            {fileName && (
              <div className="mt-5 flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Selected file
                  </p>

                  <p className="mt-1 truncate text-sm font-semibold text-slate-800">
                    {fileName}
                  </p>
                </div>

                <span className="w-fit rounded-lg bg-blue-100 px-3 py-1.5 text-xs font-semibold text-blue-700">
                  {reading ? "Processing" : "Selected"}
                </span>
              </div>
            )}

            {fileError && (
              <div className="mt-5 whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
                {fileError}
              </div>
            )}

            <div className="mt-7 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-800">
                  Supported product information
                </h3>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  SKU, Name, Regular price, Description, Brand,
                  Categories, Tags, Image, and Attribute 1–12
                  name/value pairs.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-bold text-slate-800">
                  Import information
                </h3>

                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-500">
                  <li>Excel and CSV files are supported.</li>
                  <li>
                    Armstrong workbooks are read across product
                    worksheets.
                  </li>
                  <li>Prices must be entered in USD.</li>
                  <li>
                    Product import does not create warehouse stock.
                  </li>
                  <li>
                    No fixed product-count limit is imposed by this page.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* IMPORT PREVIEW */}

        {rows.length > 0 && (
          <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:px-7">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                  Review before importing
                </p>

                <h2 className="mt-1 text-xl font-bold text-slate-900">
                  Import Preview
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {rows.length.toLocaleString()} product(s)
                  extracted successfully.
                </p>
              </div>

              <button
                type="button"
                onClick={handleImport}
                disabled={importing || missingPrices.length > 0}
                className={buttonClass}
              >
                {importing
                  ? "Importing Products..."
                  : `Import ${rows.length.toLocaleString()} Products`}
              </button>
            </div>

            {importing && (
              <div className="border-b border-blue-100 bg-blue-50 px-5 py-4 md:px-7">
                <p className="text-sm font-semibold text-blue-800">
                  Import is being processed. Please keep this page open.
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  Large imports may take some time to complete.
                </p>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
                  <div className="h-full w-1/3 animate-pulse rounded-full bg-blue-600" />
                </div>
              </div>
            )}

            {missingPrices.length > 0 && (
              <div className="border-b border-amber-200 bg-amber-50 px-5 py-4 md:px-7">
                <p className="text-sm font-bold text-amber-900">
                  {missingPrices.length.toLocaleString()} product(s)
                  need price information.
                </p>

                <p className="mt-1 text-sm text-amber-800">
                  Enter a valid price in USD in the table below.
                  No prices will be automatically invented.
                </p>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1150px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4">#</th>
                    <th className="px-5 py-4">SKU</th>
                    <th className="px-5 py-4">Product Name</th>
                    <th className="px-5 py-4">Brand</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Price USD</th>
                    <th className="px-5 py-4">Attributes</th>
                    <th className="px-5 py-4">Image</th>
                    <th className="px-5 py-4">Worksheet</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {rows.map((row, index) => {
                    const hasMissingPrice =
                      !row.regularPrice ||
                      !Number.isFinite(Number(row.regularPrice)) ||
                      Number(row.regularPrice) <= 0;

                    return (
                      <tr
                        key={`${row.sku}-${index}`}
                        className="transition hover:bg-blue-50/40"
                      >
                        <td className="px-5 py-4 text-slate-400">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {row.sku || "—"}
                        </td>

                        <td className="max-w-xs px-5 py-4 font-medium text-slate-800">
                          <div className="line-clamp-2">
                            {row.name || "—"}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {row.brand || "—"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {row.category || "—"}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-500">
                              $
                            </span>

                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={row.regularPrice}
                              onChange={(e) =>
                                updatePrice(index, e.target.value)
                              }
                              disabled={importing}
                              className={`${inputClass} ${
                                hasMissingPrice
                                  ? "border-amber-400 bg-amber-50 focus:border-amber-500 focus:ring-amber-100"
                                  : ""
                              }`}
                              placeholder="Enter price"
                              aria-label={`Price for ${row.name || row.sku}`}
                            />
                          </div>

                          {hasMissingPrice && (
                            <p className="mt-1 text-xs font-medium text-amber-700">
                              Required
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                            {Object.keys(row.attributes || {}).length}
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
                            <span className="text-slate-400">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {row.sourceSheet || "Standard"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center md:px-7">
              <span>
                Showing {rows.length.toLocaleString()} extracted
                product(s).
              </span>

              <span>
                Review all prices before submitting the import.
              </span>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between md:px-7">
              <p className="text-sm text-slate-500">
                {missingPrices.length > 0
                  ? `${missingPrices.length.toLocaleString()} price(s) still need attention.`
                  : "All products have valid prices and are ready to import."}
              </p>

              <button
                type="button"
                onClick={handleImport}
                disabled={importing || missingPrices.length > 0}
                className={buttonClass}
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
          <div className="mt-6 whitespace-pre-wrap rounded-xl border border-red-200 bg-red-50 p-5 text-sm leading-6 text-red-700">
            <p className="mb-1 font-bold">
              Import could not be completed
            </p>
            {importError}
          </div>
        )}

        {/* IMPORT SUCCESS */}

        {importResult && (
          <section className="mt-6 rounded-2xl border border-green-200 bg-white p-6 shadow-sm md:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-7 w-7"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m5 12 4 4L19 6"
                  />
                </svg>
              </div>

              <div className="flex-1">
                <h2 className="text-xl font-bold text-slate-900">
                  Import completed successfully
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Your product import has been processed successfully.
                </p>

                <div className="mt-5 inline-block rounded-xl bg-green-50 px-5 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                    Products imported
                  </p>

                  <p className="mt-1 text-3xl font-bold text-green-800">
                    {(
                      importResult.importedCount ?? 0
                    ).toLocaleString()}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() =>
                      router.push("/dashboard/inventory")
                    }
                    className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-100"
                  >
                    Go to Inventory
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

      </div>
    </main>
  );
}
