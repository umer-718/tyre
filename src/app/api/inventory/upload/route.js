
import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/permissions";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export async function POST(request) {
  try {
    const access = await requirePermission("inventory", "create");
    if (access.response) return access.response;

    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file.arrayBuffer !== "function") {
      return NextResponse.json(
        { success: false, message: "Please select an image." },
        { status: 400 }
      );
    }

    if (!ALLOWED_TYPES[file.type]) {
      return NextResponse.json(
        {
          success: false,
          message: "Use JPG, PNG, WEBP or GIF images.",
        },
        { status: 400 }
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          message: "Image must be between 1 byte and 5 MB.",
        },
        { status: 400 }
      );
    }

    const uploadDirectory = path.join(
      process.cwd(),
      "public",
      "uploads",
      "inventory"
    );

    await mkdir(uploadDirectory, { recursive: true });

    const filename =
      `${crypto.randomUUID()}${ALLOWED_TYPES[file.type]}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    await writeFile(path.join(uploadDirectory, filename), buffer);

    return NextResponse.json(
      {
        success: true,
        imageUrl: `/uploads/inventory/${filename}`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Inventory image upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to upload image.",
      },
      { status: 500 }
    );
  }
}
