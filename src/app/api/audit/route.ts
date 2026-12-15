import { NextResponse } from "next/server";
import { getClinicStore } from "@/lib/clinicData";

export async function GET() {
  try {
    const store = getClinicStore();
    return NextResponse.json({ entries: store.auditLog });
  } catch {
    return NextResponse.json({ error: "Failed to load audit history." }, { status: 500 });
  }
}
