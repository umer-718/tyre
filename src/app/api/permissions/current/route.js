import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserPermissions } from "@/lib/permissions";

// export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        {
          status: 401,
          headers: {
            "Cache-Control": "private, no-store",
          },
        }
      );
    }

    const permissions = await getUserPermissions(user.id);

    const role = String(
      user.role_name ?? user.role ?? user.roleName ?? ""
    )
      .trim()
      .toUpperCase();

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          name: user.full_name,
          email: user.email,
          role,
        },
        permissions,
      },
      {
        headers: {
          "Cache-Control": "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error("Current permissions error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to load permissions.",
      },
      { status: 500 }
    );
  }
}