import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

const NAME_REGEX = /^[A-Za-z ]{3,40}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
const ALLOWED_GENDERS = new Set(["Male", "Female", "Prefer not to say", ""]);

export async function PUT(req: Request) {
  try {
    const authUser = await requireUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const name = typeof body.name === "string" ? body.name.trim() : undefined;
    const gender = typeof body.gender === "string" ? body.gender.trim() : undefined;
    const phone = typeof body.phone === "string" ? body.phone.trim() : undefined;
    const currentPassword =
      typeof body.currentPassword === "string" ? body.currentPassword : "";
    const newPassword =
      typeof body.newPassword === "string" ? body.newPassword : "";

    if (name !== undefined && !NAME_REGEX.test(name)) {
      return NextResponse.json(
        { error: "Name must contain 3-40 letters and spaces only." },
        { status: 400 }
      );
    }

    if (gender !== undefined && !ALLOWED_GENDERS.has(gender)) {
      return NextResponse.json(
        { error: "Invalid gender selection." },
        { status: 400 }
      );
    }

    if (phone !== undefined && !PHONE_REGEX.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id: authUser.id },
    });

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (phone && phone !== existingUser.phone) {
      const phoneTaken = await prisma.user.findUnique({ where: { phone } });
      if (phoneTaken && phoneTaken.id !== existingUser.id) {
        return NextResponse.json(
          { error: "Phone number is already in use." },
          { status: 400 }
        );
      }
    }

    let hashedPassword: string | undefined;
    if (currentPassword || newPassword) {
      if (!currentPassword || !newPassword) {
        return NextResponse.json(
          { error: "Both current and new password are required." },
          { status: 400 }
        );
      }

      const validPassword = await bcrypt.compare(
        currentPassword,
        existingUser.password
      );
      if (!validPassword) {
        return NextResponse.json(
          { error: "Current password is incorrect" },
          { status: 400 }
        );
      }

      if (!PASSWORD_REGEX.test(newPassword)) {
        return NextResponse.json(
          {
            error:
              "Password must be at least 8 characters with uppercase, lowercase, number, and special character.",
          },
          { status: 400 }
        );
      }

      hashedPassword = await bcrypt.hash(newPassword, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: existingUser.id },
      data: {
        ...(name !== undefined && { name }),
        ...(gender !== undefined && { gender: gender || null }),
        ...(phone !== undefined && { phone }),
        ...(hashedPassword && { password: hashedPassword }),
      },
      select: {
        id: true,
        name: true,
        gender: true,
        email: true,
        phone: true,
      },
    });

    return NextResponse.json({
      ...updatedUser,
      passwordChanged: Boolean(hashedPassword),
    });
  } catch (error) {
    console.error("Account update error:", error);
    return NextResponse.json(
      { error: "Failed to update account" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const authUser = await requireUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: {
        id: true,
        name: true,
        gender: true,
        email: true,
        phone: true,
        addresses: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error("Account fetch error:", error);
    return NextResponse.json(
      { error: "Failed to load account" },
      { status: 500 }
    );
  }
}
