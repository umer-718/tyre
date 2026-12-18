import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserPermissions } from "@/lib/permissions";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const permissions = await getUserPermissions(user.id);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        role: user.role,
      },
      permissions,
    });
  } catch (error) {
    console.error("Current permissions error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load permissions." },
      { status: 500 }
    );
  }
}
