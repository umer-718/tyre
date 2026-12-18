import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { requirePermission } from "@/lib/permissions";

async function getId(context) {
  const params = await context.params;
  const id = Number(params.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PUT(request, context) {
  try {
    const access = await requirePermission("fitment", "update");
    if (access.response) return access.response;

    const id = await getId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid fitment ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    const variantId = Number(body.variant_id);
    const tyreSize = String(body.tyre_size || "").trim().toUpperCase();
    const width = Number(body.width);
    const aspectRatio = Number(body.aspect_ratio);
    const rimDiameter = Number(body.rim_diameter);
    const fitmentType = String(body.fitment_type || "").toUpperCase();
    const notes = String(body.notes || "").trim();

    const productId = body.product_id == null || body.product_id === ""
      ? null
      : Number(body.product_id);

    if (
      !Number.isSafeInteger(variantId) || variantId <= 0 ||
      !/^[0-9]{3}\/[0-9]{2,3}R[0-9]{2}(?:\.[0-9])?$/.test(tyreSize) ||
      !Number.isInteger(width) || width < 100 || width > 400 ||
      !Number.isInteger(aspectRatio) || aspectRatio < 20 || aspectRatio > 100 ||
      !Number.isFinite(rimDiameter) || rimDiameter < 10 || rimDiameter > 30 ||
      !["OE", "ALTERNATIVE"].includes(fitmentType) ||
      notes.length > 5000 ||
      (productId !== null &&
        (!Number.isSafeInteger(productId) || productId <= 0))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid tyre fitment details." },
        { status: 400 }
      );
    }

    const existing = await pool.query(
      "SELECT id FROM vehicle_fitments WHERE id = ?",
      [id]
    );

    if (!existing.rows.length) {
      return NextResponse.json(
        { success: false, message: "Tyre fitment not found." },
        { status: 404 }
      );
    }

    const variant = await pool.query(
      "SELECT id FROM vehicle_variants WHERE id = ? AND is_active = 1",
      [variantId]
    );

    if (!variant.rows.length) {
      return NextResponse.json(
        { success: false, message: "Active vehicle variant not found." },
        { status: 404 }
      );
    }

    if (productId !== null) {
      const product = await pool.query(
        "SELECT id FROM inventory_products WHERE id = ? AND is_active = 1",
        [productId]
      );

      if (!product.rows.length) {
        return NextResponse.json(
          { success: false, message: "Active inventory product not found." },
          { status: 404 }
        );
      }
    }

    await pool.query(`
      UPDATE vehicle_fitments
      SET variant_id = ?, tyre_size = ?, width = ?,
          aspect_ratio = ?, rim_diameter = ?, fitment_type = ?,
          product_id = ?, notes = ?, updated_by = ?
      WHERE id = ?
    `, [
      variantId,
      tyreSize,
      width,
      aspectRatio,
      rimDiameter,
      fitmentType,
      productId,
      notes || null,
      access.user.id,
      id,
    ]);

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_TYRE_SIZE_UPDATED', 'vehicle_fitment', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({ variantId, tyreSize, fitmentType, productId }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Tyre fitment updated successfully.",
    });

  } catch (error) {
    console.error("Fitment PUT error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error?.code === "ER_DUP_ENTRY"
          ? "This tyre size and fitment type already exist for this variant."
          : "Unable to update tyre fitment.",
      },
      { status: error?.code === "ER_DUP_ENTRY" ? 409 : 500 }
    );
  }
}

export async function PATCH(request, context) {
  try {
    const access = await requirePermission("fitment", "approve");
    if (access.response) return access.response;

    const id = await getId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid fitment ID." },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (typeof body.is_approved !== "boolean") {
      return NextResponse.json(
        { success: false, message: "is_approved must be true or false." },
        { status: 400 }
      );
    }

    const result = await pool.query(`
      UPDATE vehicle_fitments
      SET is_approved = ?, updated_by = ?
      WHERE id = ?
    `, [body.is_approved ? 1 : 0, access.user.id, id]);

    if (!result.affectedRows) {
      const existing = await pool.query(
        "SELECT id FROM vehicle_fitments WHERE id = ?",
        [id]
      );

      if (!existing.rows.length) {
        return NextResponse.json(
          { success: false, message: "Tyre fitment not found." },
          { status: 404 }
        );
      }
    }

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, ?, 'vehicle_fitment', ?, ?)
    `, [
      access.user.id,
      body.is_approved
        ? "FITMENT_TYRE_SIZE_APPROVED"
        : "FITMENT_TYRE_SIZE_UNAPPROVED",
      id,
      JSON.stringify({ is_approved: body.is_approved }),
    ]);

    return NextResponse.json({
      success: true,
      message: body.is_approved
        ? "Tyre fitment approved successfully."
        : "Tyre fitment approval revoked successfully.",
    });

  } catch (error) {
    console.error("Fitment approval error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update fitment approval." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  try {
    const access = await requirePermission("fitment", "delete");
    if (access.response) return access.response;

    const id = await getId(context);

    if (!id) {
      return NextResponse.json(
        { success: false, message: "Invalid fitment ID." },
        { status: 400 }
      );
    }

    const existing = await pool.query(
      "SELECT id, tyre_size, fitment_type FROM vehicle_fitments WHERE id = ?",
      [id]
    );

    if (!existing.rows.length) {
      return NextResponse.json(
        { success: false, message: "Tyre fitment not found." },
        { status: 404 }
      );
    }

    await pool.query(
      "DELETE FROM vehicle_fitments WHERE id = ?",
      [id]
    );

    await pool.query(`
      INSERT INTO audit_logs
        (user_id, action, entity_type, entity_id, details)
      VALUES (?, 'FITMENT_TYRE_SIZE_DELETED', 'vehicle_fitment', ?, ?)
    `, [
      access.user.id,
      id,
      JSON.stringify({
        tyreSize: existing.rows[0].tyre_size,
        fitmentType: existing.rows[0].fitment_type,
      }),
    ]);

    return NextResponse.json({
      success: true,
      message: "Tyre fitment deleted successfully.",
    });

  } catch (error) {
    console.error("Fitment DELETE error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete tyre fitment." },
      { status: 500 }
    );
  }
}