import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.address.findUnique({ where: { id } });

    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    const body = await req.json();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const pincode = String(body.pincode || "").trim();
    const locality = String(body.locality || "").trim();
    const area = String(body.area || "").trim();
    const city = String(body.city || "").trim();
    const state = String(body.state || "").trim();
    const landmark = body.landmark ? String(body.landmark).trim() : null;
    const alternatePhone = body.alternatePhone
      ? String(body.alternatePhone).trim()
      : null;
    const addressType = body.addressType === "WORK" ? "WORK" : "HOME";

    if (!name || !phone || !pincode || !locality || !area || !city || !state) {
      return NextResponse.json(
        { error: "Please fill in all required address fields." },
        { status: 400 }
      );
    }

    if (!/^[6-9]\d{9}$/.test(phone) || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: "Invalid phone number or 6-digit pincode." },
        { status: 400 }
      );
    }

    const updatedAddress = await prisma.address.update({
      where: { id },
      data: {
        name,
        phone,
        pincode,
        locality,
        area,
        city,
        state,
        landmark,
        alternatePhone,
        addressType,
      },
    });

    return NextResponse.json(updatedAddress);
  } catch (error) {
    console.error("Address PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update address" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const existing = await prisma.address.findUnique({ where: { id } });

    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: "Address not found" }, { status: 404 });
    }

    await prisma.address.delete({ where: { id } });
    return NextResponse.json({ message: "Address deleted" });
  } catch (error) {
    console.error("Address DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete address" },
      { status: 500 }
    );
  }
}
