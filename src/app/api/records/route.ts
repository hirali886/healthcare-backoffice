import { NextRequest, NextResponse } from "next/server";
import { getClinicStore, PatientRecord, RecordStatus } from "@/lib/clinicData";

const ALLOWED_SORT_FIELDS = new Set(["patientName", "mrn", "department", "lastVisit", "status", "age"]);
const ALLOWED_STATUSES = new Set(["Active", "Follow-up", "Discharged", "Archived"]);

export async function GET(req: NextRequest) {
  try {
    const store = getClinicStore();
    const { searchParams } = new URL(req.url);

    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "10", 10) || 10));
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const department = searchParams.get("department") || "ALL";
    const status = searchParams.get("status") || "ALL";
    const sortByRaw = searchParams.get("sortBy") || "lastVisit";
    const sortBy = ALLOWED_SORT_FIELDS.has(sortByRaw) ? sortByRaw : "lastVisit";
    const sortDir = searchParams.get("sortDir") === "asc" ? "asc" : "desc";

    let filtered = store.records.filter((item) => {
      const matchesDept = department === "ALL" || item.department === department;
      const matchesStatus = status === "ALL" || item.status === status;
      const matchesQuery =
        !q ||
        item.patientName.toLowerCase().includes(q) ||
        item.mrn.toLowerCase().includes(q) ||
        item.doctor.toLowerCase().includes(q) ||
        item.department.toLowerCase().includes(q);
      return matchesDept && matchesStatus && matchesQuery;
    });

    filtered = [...filtered].sort((a, b) => {
      const av = a[sortBy as keyof PatientRecord];
      const bv = b[sortBy as keyof PatientRecord];
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === "asc" ? cmp : -cmp;
    });

    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize);

    return NextResponse.json({
      items,
      pagination: {
        page: safePage,
        pageSize,
        totalItems,
        totalPages,
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch patient records." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const ids = Array.isArray(body?.ids) ? body.ids.filter((x: unknown): x is string => typeof x === "string") : [];
    const nextStatus = body?.nextStatus as RecordStatus;
    const actor = typeof body?.actor === "string" && body.actor.trim() ? body.actor.trim() : "Clinic Operations Staff";

    if (ids.length === 0) {
      return NextResponse.json({ error: "Select at least one record for bulk action." }, { status: 400 });
    }
    if (!ALLOWED_STATUSES.has(nextStatus)) {
      return NextResponse.json({ error: "Invalid target status provided." }, { status: 400 });
    }

    const store = getClinicStore();
    const idSet = new Set(ids);
    let updatedCount = 0;
    const updatedNames: string[] = [];

    store.records = store.records.map((rec) => {
      if (idSet.has(rec.id)) {
        updatedCount += 1;
        updatedNames.push(`${rec.patientName} (${rec.mrn})`);
        return { ...rec, status: nextStatus };
      }
      return rec;
    });

    if (updatedCount === 0) {
      return NextResponse.json({ error: "No matching records found to update." }, { status: 404 });
    }

    const entry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      actor,
      action: `BULK_STATUS_${nextStatus.toUpperCase().replace(/[^A-Z]/g, "_")}`,
      targetCount: updatedCount,
      targetIds: ids,
      details: `Set status to "${nextStatus}" for ${updatedCount} record(s): ${updatedNames.slice(0, 3).join(", ")}${updatedNames.length > 3 ? "..." : ""}`,
    };
    store.auditLog.unshift(entry);

    return NextResponse.json({
      updatedCount,
      nextStatus,
      auditEntry: entry,
    });
  } catch {
    return NextResponse.json({ error: "Invalid bulk action request payload." }, { status: 400 });
  }
}
