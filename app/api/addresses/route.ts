import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(addresses);
  } catch (error) {
    console.error("Addresses GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch addresses" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

    if (!/^[6-9]\d{9}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit phone number." },
        { status: 400 }
      );
    }

    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit pincode." },
        { status: 400 }
      );
    }

    const address = await prisma.address.create({
      data: {
        userId: user.id,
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

    return NextResponse.json(address, { status: 201 });
  } catch (error) {
    console.error("Addresses POST error:", error);
    return NextResponse.json(
      { error: "Failed to add address" },
      { status: 500 }
    );
  }
}
