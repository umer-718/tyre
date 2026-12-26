
import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

/* =========================================================
   HELPERS
========================================================= */

function validPrice(value, field, nullable = false) {
  if (
    nullable &&
    (value === null || value === "" || value === undefined)
  ) {
    return null;
  }

  const text = String(value ?? "").trim();

  if (!/^\d{1,12}(\.\d{1,2})?$/.test(text)) {
    throw new Error(
      `${field} must be a valid amount with up to 2 decimal places.`
    );
  }

  const number = Number(text);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error(`${field} cannot be negative.`);
  }

  return number.toFixed(2);
}

function validDate(value, field) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const text = String(value).trim();

  if (
    !/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?)?$/.test(
      text
    )
  ) {
    throw new Error(`${field} is invalid.`);
  }

  const date = new Date(text);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`${field} is invalid.`);
  }

  return text.replace("T", " ");
}

function samePrice(a, b) {
  if (a === null || a === undefined || a === "") {
    return b === null || b === undefined || b === "";
  }

  if (b === null || b === undefined || b === "") {
    return false;
  }

  return Number(a) === Number(b);
}

function sameDate(a, b) {
  const normalize = (value) => {
    if (!value) return null;

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? String(value)
      : date.getTime();
  };

  return normalize(a) === normalize(b);
}

function positiveId(value) {
  const number = Number(value);

  return Number.isSafeInteger(number) && number > 0
    ? number
    : null;
}

/* =========================================================
   GET PRODUCT PRICING, VENDOR HISTORY, CUSTOMER PRICING
   AND ACTUAL CUSTOMER SALES HISTORY

   Permission: product_pricing.view
========================================================= */

export async function GET(request) {
  try {
    const access = await requirePermission(
      "product_pricing",
      "view"
    );

    if (access.response) {
      return access.response;
    }

    const { searchParams } = new URL(request.url);

    const search = String(
      searchParams.get("search") || ""
    ).trim();

    const status = String(
      searchParams.get("status") || "ACTIVE"
    ).toUpperCase();

    const requestedPage = Number.parseInt(
      searchParams.get("page") || "1",
      10
    );

    const requestedLimit = Number.parseInt(
      searchParams.get("limit") || "20",
      10
    );

    const page = Math.max(
      Number.isSafeInteger(requestedPage)
        ? requestedPage
        : 1,
      1
    );

    const limit = Math.min(
      Math.max(
        Number.isSafeInteger(requestedLimit)
          ? requestedLimit
          : 20,
        1
      ),
      100
    );

    if (!["ACTIVE", "INACTIVE", "ALL"].includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid product status filter.",
        },
        { status: 400 }
      );
    }

    const conditions = [];
    const values = [];

    if (search) {
      conditions.push(`
        (
          LOWER(p.sku) LIKE LOWER(?)
          OR LOWER(p.name) LIKE LOWER(?)
          OR LOWER(COALESCE(p.brand, '')) LIKE LOWER(?)
          OR LOWER(COALESCE(p.barcode, '')) LIKE LOWER(?)
        )
      `);

      const term = `%${search}%`;

      values.push(term, term, term, term);
    }

    if (status === "ACTIVE") {
      conditions.push("p.is_active = 1");
    } else if (status === "INACTIVE") {
      conditions.push("p.is_active = 0");
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    /* =====================================================
       TOTAL PRODUCT COUNT
    ===================================================== */

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total
        FROM inventory_products p
        ${whereClause}
      `,
      values
    );

    const total = Number(
      countResult.rows[0]?.total || 0
    );

    const offset = (page - 1) * limit;

    /* =====================================================
       PRODUCTS AND DEFAULT PRICING
    ===================================================== */

    const result = await pool.query(
      `
        SELECT
          p.id,
          p.sku,
          p.barcode,
          p.name,
          p.brand,
          p.category,
          p.image_url,
          p.currency,
          p.is_active,

          p.regular_price,

          COALESCE(
            pp.retail_price,
            p.regular_price
          ) AS retail_price,

          pp.cost_price,
          pp.sale_price,
          pp.sale_start_date,
          pp.sale_end_date,

          CASE
            WHEN pp.sale_price IS NOT NULL
              AND (
                pp.sale_start_date IS NULL
                OR pp.sale_start_date <= NOW()
              )
              AND (
                pp.sale_end_date IS NULL
                OR pp.sale_end_date >= NOW()
              )
            THEN 1
            ELSE 0
          END AS sale_is_current

        FROM inventory_products p

        LEFT JOIN product_prices pp
          ON pp.product_id = p.id
          AND pp.is_active = 1

        ${whereClause}

        ORDER BY p.id DESC
        LIMIT ? OFFSET ?
      `,
      [...values, limit, offset]
    );

    const productIds = result.rows.map(
      (product) => product.id
    );

    let vendorPrices = [];
    let vendorPriceHistory = [];

    let customerPrices = [];
    let customerPriceHistory = [];

    let salesHistory = [];

    /* =====================================================
       VENDOR, CUSTOMER AND SALES HISTORY

       Only load records for products on the current page.
    ===================================================== */

    if (productIds.length > 0) {
      const placeholders = productIds
        .map(() => "?")
        .join(", ");

      /* ===================================================
         VENDOR-SPECIFIC CURRENT PRICES
      =================================================== */

      const vendorPriceResult = await pool.query(
        `
          SELECT
            vpp.id,
            vpp.vendor_id,
            vpp.product_id,

            v.company_name AS vendor_name,

            vpp.purchase_price,
            vpp.currency,
            vpp.minimum_quantity,
            vpp.effective_from,
            vpp.effective_to,
            vpp.is_active,
            vpp.notes,
            vpp.created_at,
            vpp.updated_at

          FROM vendor_product_prices vpp

          INNER JOIN inventory_vendors v
            ON v.id = vpp.vendor_id

          WHERE vpp.product_id IN (${placeholders})

          ORDER BY
            vpp.product_id ASC,
            v.company_name ASC,
            vpp.effective_from DESC,
            vpp.created_at DESC,
            vpp.id DESC
        `,
        productIds
      );

      vendorPrices = vendorPriceResult.rows;

      /* ===================================================
         COMPLETE VENDOR PURCHASE PRICE HISTORY
      =================================================== */

      const vendorHistoryResult = await pool.query(
        `
          SELECT
            h.id,
            h.product_id,

            h.entity_id AS vendor_id,

            v.company_name AS vendor_name,

            h.price_type,
            h.old_price,
            h.new_price,
            h.currency,
            h.change_reason,
            h.changed_by,
            h.created_at

          FROM product_price_history h

          INNER JOIN inventory_vendors v
            ON v.id = h.entity_id

          WHERE h.entity_type = 'VENDOR'
            AND h.price_type = 'PURCHASE'
            AND h.product_id IN (${placeholders})

          ORDER BY
            h.created_at DESC,
            h.id DESC
        `,
        productIds
      );

      vendorPriceHistory = vendorHistoryResult.rows;

      /* ===================================================
         CUSTOMER-SPECIFIC CURRENT PRICES
      =================================================== */

      const customerPriceResult = await pool.query(
        `
          SELECT
            cpp.id,
            cpp.customer_id,
            cpp.product_id,

            c.name AS customer_name,
            c.phone AS customer_phone,

            cpp.price_type,
            cpp.selling_price,
            cpp.currency,
            cpp.minimum_quantity,
            cpp.effective_from,
            cpp.effective_to,
            cpp.is_active,
            cpp.notes,
            cpp.created_at,
            cpp.updated_at

          FROM customer_product_prices cpp

          INNER JOIN customers c
            ON c.id = cpp.customer_id

          WHERE cpp.product_id IN (${placeholders})

          ORDER BY
            cpp.product_id ASC,
            c.name ASC,
            cpp.price_type ASC,
            cpp.effective_from DESC,
            cpp.created_at DESC,
            cpp.id DESC
        `,
        productIds
      );

      customerPrices = customerPriceResult.rows;

      /* ===================================================
         COMPLETE CUSTOMER PRICE HISTORY
      =================================================== */

      const customerHistoryResult = await pool.query(
        `
          SELECT
            h.id,
            h.product_id,

            h.entity_id AS customer_id,

            c.name AS customer_name,
            c.phone AS customer_phone,

            h.price_type,
            h.old_price,
            h.new_price,
            h.currency,
            h.change_reason,
            h.changed_by,
            h.created_at

          FROM product_price_history h

          INNER JOIN customers c
            ON c.id = h.entity_id

          WHERE h.entity_type = 'CUSTOMER'
            AND h.product_id IN (${placeholders})

          ORDER BY
            h.created_at DESC,
            h.id DESC
        `,
        productIds
      );

      customerPriceHistory = customerHistoryResult.rows;

      /* ===================================================
         ACTUAL CUSTOMER SALES HISTORY

         One record for each sold product line.

         LEFT JOIN allows older invoices without customer_id
         to display their saved customer details.
      =================================================== */

      const salesHistoryResult = await pool.query(
        `
          SELECT
            si.id AS sale_item_id,
            s.id AS sale_id,
            si.product_id,

            s.customer_id,

            COALESCE(
              c.name,
              s.customer_name,
              'Walk-in Customer'
            ) AS customer_name,

            COALESCE(
              c.phone,
              s.customer_phone
            ) AS customer_phone,

            s.invoice_number,
            s.sale_date,

            si.quantity,
            si.unit_price,
            si.discount_amount,
            si.line_total,

            s.subtotal,
            s.discount_total,
            s.grand_total,
            s.currency,
            s.status

          FROM inventory_sale_items si

          INNER JOIN inventory_sales s
            ON s.id = si.sale_id

          LEFT JOIN customers c
            ON c.id = s.customer_id

          WHERE si.product_id IN (${placeholders})

          ORDER BY
            s.sale_date DESC,
            s.id DESC,
            si.id DESC
        `,
        productIds
      );

      salesHistory = salesHistoryResult.rows;
    }

    /* =====================================================
       RESPONSE
    ===================================================== */

    return NextResponse.json({
      success: true,

      products: result.rows,

      vendorPrices,
      vendorPriceHistory,

      customerPrices,
      customerPriceHistory,

      salesHistory,

      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error(
      "Product pricing GET error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load product pricing.",
      },
      { status: 500 }
    );
  }
}

/* =========================================================
   UPDATE PRODUCT PRICING

   Permission: product_pricing.update
========================================================= */

export async function PUT(request) {
  let client;
  let transactionStarted = false;

  try {
    const access = await requirePermission(
      "product_pricing",
      "update"
    );

    if (access.response) {
      return access.response;
    }

    const body = await request.json();

    const productId = positiveId(body.productId);

    if (!productId) {
      return NextResponse.json(
        {
          success: false,
          message: "A valid product ID is required.",
        },
        { status: 400 }
      );
    }

    let costPrice;
    let retailPrice;
    let salePrice;
    let saleStartDate;
    let saleEndDate;

    /* =====================================================
       VALIDATE PRICES AND DATES
    ===================================================== */

    try {
      costPrice = validPrice(
        body.costPrice,
        "Cost price",
        true
      );

      retailPrice = validPrice(
        body.retailPrice,
        "Retail price"
      );

      salePrice = validPrice(
        body.salePrice,
        "Sale price",
        true
      );

      saleStartDate = validDate(
        body.saleStartDate,
        "Sale start date"
      );

      saleEndDate = validDate(
        body.saleEndDate,
        "Sale end date"
      );
    } catch (error) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: 400 }
      );
    }

    if (
      salePrice !== null &&
      Number(salePrice) > Number(retailPrice)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Sale price cannot be greater than retail price.",
        },
        { status: 400 }
      );
    }

    if (
      saleStartDate &&
      saleEndDate &&
      new Date(saleEndDate) < new Date(saleStartDate)
    ) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Sale end date cannot be earlier than sale start date.",
        },
        { status: 400 }
      );
    }

    const changeReason = String(
      body.changeReason || ""
    )
      .trim()
      .slice(0, 1000);

    /* =====================================================
       START TRANSACTION
    ===================================================== */

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    /* =====================================================
       LOCK AND GET PRODUCT
    ===================================================== */

    const productResult = await client.query(
      `
        SELECT
          id,
          sku,
          name,
          regular_price,
          currency

        FROM inventory_products

        WHERE id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [productId]
    );

    const product = productResult.rows[0];

    if (!product) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return NextResponse.json(
        {
          success: false,
          message: "Product not found.",
        },
        { status: 404 }
      );
    }

    /* =====================================================
       UPDATE PRODUCT REGULAR PRICE
    ===================================================== */

    if (
      Number(product.regular_price) !==
      Number(retailPrice)
    ) {
      await client.query(
        `
          UPDATE inventory_products

          SET
            regular_price = ?,
            updated_by = ?,
            updated_at = CURRENT_TIMESTAMP(3)

          WHERE id = ?
        `,
        [
          retailPrice,
          access.user.id,
          productId,
        ]
      );
    }

    /* =====================================================
       GET EXISTING PRODUCT PRICES
    ===================================================== */

    const existingResult = await client.query(
      `
        SELECT *
        FROM product_prices
        WHERE product_id = ?
        LIMIT 1
        FOR UPDATE
      `,
      [productId]
    );

    const existing = existingResult.rows[0] || null;

    const oldValues = {
      COST: existing?.cost_price ?? null,

      RETAIL:
        existing?.retail_price ??
        product.regular_price,

      SALE: existing?.sale_price ?? null,
    };

    /* =====================================================
       INSERT OR UPDATE PRODUCT PRICES
    ===================================================== */

    if (existing) {
      await client.query(
        `
          UPDATE product_prices

          SET
            cost_price = ?,
            retail_price = ?,
            sale_price = ?,
            currency = ?,
            sale_start_date = ?,
            sale_end_date = ?,
            is_active = 1,
            updated_at = CURRENT_TIMESTAMP(3)

          WHERE product_id = ?
        `,
        [
          costPrice,
          retailPrice,
          salePrice,
          product.currency || "USD",
          saleStartDate,
          saleEndDate,
          productId,
        ]
      );
    } else {
      await client.query(
        `
          INSERT INTO product_prices (
            product_id,
            cost_price,
            retail_price,
            sale_price,
            currency,
            sale_start_date,
            sale_end_date,
            is_active
          )

          VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        `,
        [
          productId,
          costPrice,
          retailPrice,
          salePrice,
          product.currency || "USD",
          saleStartDate,
          saleEndDate,
        ]
      );
    }

    /* =====================================================
       DETECT PRICE CHANGES
    ===================================================== */

    const newValues = {
      COST: costPrice,
      RETAIL: retailPrice,
      SALE: salePrice,
    };

    const historyTypes = [
      "COST",
      "RETAIL",
      "SALE",
    ];

    const changes = [];

    for (const priceType of historyTypes) {
      if (
        !samePrice(
          oldValues[priceType],
          newValues[priceType]
        )
      ) {
        changes.push({
          priceType,
          oldPrice: oldValues[priceType],
          newPrice: newValues[priceType],
        });
      }
    }

    if (
      !sameDate(
        existing?.sale_start_date,
        saleStartDate
      )
    ) {
      changes.push({
        priceType: "SALE",
        oldPrice: oldValues.SALE,
        newPrice: salePrice,
        reason: "Sale start date changed",
      });
    }

    if (
      !sameDate(
        existing?.sale_end_date,
        saleEndDate
      )
    ) {
      changes.push({
        priceType: "SALE",
        oldPrice: oldValues.SALE,
        newPrice: salePrice,
        reason: "Sale end date changed",
      });
    }

    /* =====================================================
       SAVE PRODUCT PRICE HISTORY
    ===================================================== */

    for (const change of changes) {
      await client.query(
        `
          INSERT INTO product_price_history (
            product_id,
            entity_type,
            entity_id,
            price_type,
            old_price,
            new_price,
            currency,
            changed_by,
            change_reason
          )

          VALUES (
            ?,
            'PRODUCT',
            NULL,
            ?,
            ?,
            ?,
            ?,
            ?,
            ?
          )
        `,
        [
          productId,
          change.priceType,
          change.oldPrice,
          change.newPrice,
          product.currency || "USD",
          access.user.id,
          change.reason ||
            changeReason ||
            "Product pricing updated.",
        ]
      );
    }

    /* =====================================================
       AUDIT LOG
    ===================================================== */

    await client.query(
      `
        INSERT INTO audit_logs (
          user_id,
          action,
          entity_type,
          entity_id,
          details
        )

        VALUES (
          ?,
          'PRODUCT_PRICING_UPDATED',
          'inventory_product',
          ?,
          ?
        )
      `,
      [
        access.user.id,
        productId,
        JSON.stringify({
          sku: product.sku,
          productName: product.name,
          oldPrices: oldValues,
          newPrices: newValues,
          saleStartDate,
          saleEndDate,
          reason: changeReason || null,
        }),
      ]
    );

    /* =====================================================
       COMMIT
    ===================================================== */

    await client.query("COMMIT");
    transactionStarted = false;

    return NextResponse.json({
      success: true,
      message: "Product pricing updated successfully.",
      changes,
    });
  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error(
      "Product pricing PUT error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update product pricing.",
      },
      { status: 500 }
    );
  } finally {
    client?.release();
  }
}
