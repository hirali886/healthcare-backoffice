"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  History,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import type { AuditEntry, PatientRecord, RecordStatus } from "@/lib/clinicData";

interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

const STATUS_BADGE: Record<RecordStatus, string> = {
  Active: "bg-emerald-100 text-emerald-950 border-emerald-300",
  "Follow-up": "bg-amber-100 text-amber-950 border-amber-300",
  Discharged: "bg-sky-100 text-sky-950 border-sky-300",
  Archived: "bg-slate-200 text-slate-900 border-slate-300",
};

export default function AdminBackofficePage() {
  const [activeTab, setActiveTab] = useState<"records" | "audit">("records");

  const [records, setRecords] = useState<PatientRecord[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: 10,
    totalItems: 0,
    totalPages: 1,
  });

  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("lastVisit");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkTargetStatus, setBulkTargetStatus] = useState<RecordStatus>("Follow-up");
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [submittingBulk, setSubmittingBulk] = useState(false);

  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(searchInput);
      setPagination((prev) => ({ ...prev, page: 1 }));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        page: String(pagination.page),
        pageSize: String(pagination.pageSize),
        q: query,
        department,
        status: statusFilter,
        sortBy,
        sortDir,
      });
      const res = await fetch(`/api/records?${params.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load records.");
      }
      setRecords(data.items);
      setPagination(data.pagination);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Network error while loading records.");
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.pageSize, query, department, statusFilter, sortBy, sortDir]);

  const fetchAudit = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch("/api/audit", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setAuditEntries(data.entries || []);
      }
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  useEffect(() => {
    if (activeTab === "audit") {
      fetchAudit();
    }
  }, [activeTab, fetchAudit]);

  const allVisibleSelected = useMemo(
    () => records.length > 0 && records.every((r) => selectedIds.includes(r.id)),
    [records, selectedIds]
  );

  function toggleSelectAll() {
    if (allVisibleSelected) {
      const visibleSet = new Set(records.map((r) => r.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set(selectedIds);
      records.forEach((r) => merged.add(r.id));
      setSelectedIds(Array.from(merged));
    }
  }

  function toggleSelectOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleSort(field: string) {
    if (sortBy === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir("asc");
    }
    setPagination((prev) => ({ ...prev, page: 1 }));
  }

  async function confirmBulkUpdate() {
    if (selectedIds.length === 0) return;
    setSubmittingBulk(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: selectedIds,
          nextStatus: bulkTargetStatus,
          actor: "Ahmedabad Clinic Desk",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Bulk update failed.");
      }
      setConfirmModalOpen(false);
      setSelectedIds([]);
      setBannerMsg(
        `Updated ${data.updatedCount} patient record(s) to "${data.nextStatus}" and recorded an audit entry.`
      );
      await Promise.all([fetchRecords(), fetchAudit()]);
    } catch (err: unknown) {
      setConfirmModalOpen(false);
      setErrorMsg(err instanceof Error ? err.message : "Could not apply bulk action.");
    } finally {
      setSubmittingBulk(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-lg bg-teal-800 p-2.5 text-white" aria-hidden="true">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                Ahmedabad Multi-Specialty Clinic — Admin Back-office
              </h1>
              <p className="text-sm text-slate-700">
                Patient records, server-side pagination, confirmed bulk actions, and audit log
              </p>
            </div>
          </div>

          <nav aria-label="Back-office sections" className="flex gap-2" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "records"}
              onClick={() => setActiveTab("records")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 ${
                activeTab === "records"
                  ? "bg-teal-800 text-white"
                  : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              }`}
            >
              <ClipboardList className="h-4 w-4" aria-hidden="true" />
              Patient Records
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "audit"}
              onClick={() => setActiveTab("audit")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 ${
                activeTab === "audit"
                  ? "bg-teal-800 text-white"
                  : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              }`}
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Audit History
            </button>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div aria-live="polite" className="space-y-3">
          {bannerMsg && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950"
            >
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-800" aria-hidden="true" />
                {bannerMsg}
              </span>
              <button
                type="button"
                onClick={() => setBannerMsg(null)}
                aria-label="Dismiss notification"
                className="rounded p-1 text-emerald-900 hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-950"
            >
              <span className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                {errorMsg}
              </span>
              <button
                type="button"
                onClick={fetchRecords}
                className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-900 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-700"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {activeTab === "records" ? (
          <section aria-labelledby="records-heading" className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                <div className="md:col-span-2">
                  <label htmlFor="search-records" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Search Patient, MRN, Doctor or Specialty
                  </label>
                  <div className="relative mt-1">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-600"
                      aria-hidden="true"
                    />
                    <input
                      id="search-records"
                      type="search"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="e.g. Aarohi, AHD-CLN-1001, Cardiology..."
                      className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="dept-filter" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Department
                  </label>
                  <select
                    id="dept-filter"
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      setPagination((prev) => ({ ...prev, page: 1 }));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value="ALL">All Departments</option>
                    <option value="Cardiology">Cardiology</option>
                    <option value="Orthopedics">Orthopedics</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Pediatrics">Pediatrics</option>
                    <option value="Diagnostics">Diagnostics</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="status-filter" className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Record Status
                  </label>
                  <select
                    id="status-filter"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPagination((prev) => ({ ...prev, page: 1 }));
                    }}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Discharged">Discharged</option>
                    <option value="Archived">Archived</option>
                  </select>
                </div>
              </div>

              {selectedIds.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-300 bg-teal-50 px-4 py-3">
                  <p className="text-sm font-semibold text-teal-950">
                    {selectedIds.length} record(s) selected
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="bulk-status-select" className="text-xs font-semibold text-teal-950">
                      Set status to:
                    </label>
                    <select
                      id="bulk-status-select"
                      value={bulkTargetStatus}
                      onChange={(e) => setBulkTargetStatus(e.target.value as RecordStatus)}
                      className="rounded-md border border-teal-700 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-800"
                    >
                      <option value="Active">Active</option>
                      <option value="Follow-up">Follow-up</option>
                      <option value="Discharged">Discharged</option>
                      <option value="Archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setConfirmModalOpen(true)}
                      className="rounded-md bg-teal-800 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-teal-900 focus:outline-none focus:ring-2 focus:ring-teal-800 focus:ring-offset-2"
                    >
                      Apply Bulk Action
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-600"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 id="records-heading" className="text-base font-semibold text-slate-900">
                  Clinic Patient Records ({pagination.totalItems} total)
                </h2>
                <div className="flex items-center gap-2">
                  <label htmlFor="page-size-select" className="text-xs font-medium text-slate-700">
                    Rows per page:
                  </label>
                  <select
                    id="page-size-select"
                    value={pagination.pageSize}
                    onChange={(e) =>
                      setPagination((prev) => ({
                        ...prev,
                        page: 1,
                        pageSize: Number.parseInt(e.target.value, 10),
                      }))
                    }
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-800">
                    <tr>
                      <th scope="col" className="w-10 px-4 py-3">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all visible patient records"
                          className="h-4 w-4 rounded border-slate-400 text-teal-800 focus:ring-2 focus:ring-teal-700"
                        />
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("mrn")}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-teal-800 focus:outline-none focus:underline"
                        >
                          MRN <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("patientName")}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-teal-800 focus:outline-none focus:underline"
                        >
                          Patient <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("department")}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-teal-800 focus:outline-none focus:underline"
                        >
                          Department <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                      <th scope="col" className="px-4 py-3">Physician</th>
                      <th scope="col" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("lastVisit")}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-teal-800 focus:outline-none focus:underline"
                        >
                          Last Visit <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleSort("status")}
                          className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-teal-800 focus:outline-none focus:underline"
                        >
                          Status <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {loading ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm font-medium text-slate-700">
                          Loading clinic records from server...
                        </td>
                      </tr>
                    ) : records.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-700">
                          No patient records match your current search or filter criteria.
                        </td>
                      </tr>
                    ) : (
                      records.map((rec) => {
                        const isChecked = selectedIds.includes(rec.id);
                        return (
                          <tr
                            key={rec.id}
                            className={isChecked ? "bg-teal-50/70" : "hover:bg-slate-50"}
                          >
                            <td className="px-4 py-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleSelectOne(rec.id)}
                                aria-label={`Select ${rec.patientName} (${rec.mrn})`}
                                className="h-4 w-4 rounded border-slate-400 text-teal-800 focus:ring-2 focus:ring-teal-700"
                              />
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                              {rec.mrn}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-slate-950">{rec.patientName}</div>
                              <div className="text-xs text-slate-600">
                                {rec.age} yrs • {rec.phone}
                              </div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-slate-800">{rec.department}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-slate-800">{rec.doctor}</td>
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-800">
                              {rec.lastVisit}
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE[rec.status]}`}
                              >
                                {rec.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row">
                <p className="text-xs font-medium text-slate-700">
                  Page <span className="font-bold text-slate-950">{pagination.page}</span> of <span className="font-bold text-slate-950">{pagination.totalPages}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1 || loading}
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages || loading}
                    onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-700"
                  >
                    Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section aria-labelledby="audit-heading" className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 id="audit-heading" className="text-lg font-bold text-slate-950">
                  Audit History
                </h2>
                <p className="text-sm text-slate-700">
                  Chronological trail of bulk record actions and clinic administrative changes
                </p>
              </div>
              <button
                type="button"
                onClick={fetchAudit}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-700"
              >
                Refresh Log
              </button>
            </div>

            {auditLoading ? (
              <p className="py-8 text-center text-sm text-slate-700">Loading audit history...</p>
            ) : auditEntries.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-700">No audit entries recorded yet.</p>
            ) : (
              <ol className="divide-y divide-slate-200">
                {auditEntries.map((entry) => (
                  <li key={entry.id} className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-teal-900">
                        {entry.action}
                      </span>
                      <time dateTime={entry.timestamp} className="font-mono text-xs text-slate-600">
                        {new Date(entry.timestamp).toLocaleString("en-IN")}
                      </time>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-900">{entry.details}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      Actor: {entry.actor} • Affected records: {entry.targetCount}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}
      </main>

      {confirmModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2 id="confirm-modal-title" className="text-lg font-bold text-slate-950">
              Confirm Bulk Status Update
            </h2>
            <p className="mt-2 text-sm text-slate-700">
              You are about to set status to <strong className="text-slate-950">{bulkTargetStatus}</strong> for{" "}
              <strong className="text-slate-950">{selectedIds.length}</strong> selected patient record(s). This action will be logged in Audit History.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={submittingBulk}
                onClick={() => setConfirmModalOpen(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingBulk}
                onClick={confirmBulkUpdate}
                className="rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-teal-800 focus:ring-offset-2"
              >
                {submittingBulk ? "Updating..." : "Confirm & Log"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}