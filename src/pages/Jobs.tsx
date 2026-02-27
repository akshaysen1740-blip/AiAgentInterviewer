import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import axiosInstance from "@/lib/axiosInstance";
import { Loader } from "@/components/Loader";

const handleDownload = async (url: string, filename: string) => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch (err) {
    console.error("Download failed:", err);
  }
};

const API_BASE_URL = axiosInstance.defaults.baseURL ?? "";

type ApiJob = {
  Id: number | string;
  JDCode: string;
  Name: string;
  Designation: string;
  Summary?: string;
  Primary_skill?: string;
  Secondary_skills?: string;
  Experience?: string;
  No_of_Positions?: string | number;
  StartDate?: string | null;
  EndDate?: string | null;
  JD_url?: string | null;
  IsArchive?: boolean;
  IsActive?: boolean;
  CreatedBy?: string;
  CreatedDate?: string;
  ModifiedBy?: string | null;
  ModifiedDate?: string | null;
};

const Jobs = () => {
  const [jobs, setJobs] = useState<ApiJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Frontend-only pagination
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(0);
  const list = jobs;
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const startIdx = currentPage * PAGE_SIZE;
  const paged = list.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    let mounted = true;
    const fetchJobs = async () => {
      try {
        const res = await axiosInstance.get("/jobs/");
        const raw = res?.data ?? res;
        if (!mounted) return;
        // handle direct array or common wrapper shapes
        const payload: ApiJob[] = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.results)
            ? raw.results
            : Array.isArray(raw?.data)
              ? raw.data
              : Array.isArray(raw?.jobs)
                ? raw.jobs
                : [];
        setJobs(payload);
      } catch (err: any) {
        console.error("Failed to load jobs:", err);
        if (mounted) setError(err?.message || "Failed to load jobs");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchJobs();
    return () => {
      mounted = false;
    };
  }, []);

  function fmtDate(iso?: string | null) {
    if (!iso) return "—";
    try {
      return new Date(iso).toLocaleDateString("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "—";
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader text="Loading candidates..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Job Details</h2>
        <p className="text-sm text-muted-foreground">Manage open positions</p>
      </div>

      {loading && (
        <p className="text-sm text-muted-foreground">Loading jobs…</p>
      )}
      {error && <p className="text-sm text-destructive">Error: {error}</p>}

      <div className="rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-700 text-slate-100">
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  JD Code
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Name
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Designation
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Experience
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  No. of Positions
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Start Date
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  End Date
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  JD Doc
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.map((job, idx) => {
                const rowIndex = startIdx + idx;
                const jdUrl = job.JD_url
                  ? `${API_BASE_URL}/${job.JD_url}`
                  : null;

                return (
                  <tr
                    key={String(job.Id)}
                    className={`transition-colors hover:bg-slate-50 ${rowIndex % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}
                  >
                    <td className="px-5 py-3.5 text-muted-foreground font-medium whitespace-nowrap">
                      {job.JDCode ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-foreground whitespace-nowrap">
                      {job.Name ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {job.Designation ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {job.Experience ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground text-center">
                      {job.No_of_Positions ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {fmtDate(job.StartDate) ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground whitespace-nowrap">
                      {fmtDate(job.EndDate) ?? "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      {jdUrl ? (
                        <button
                          onClick={() =>
                            handleDownload(jdUrl, job.JDCode ?? "jd-document")
                          }
                          className="inline-flex items-center gap-1.5 rounded-md bg-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download
                        </button>
                      ) : (
                        <span className="text-muted-foreground text-xs">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!loading && list.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-muted-foreground"
                  >
                    No jobs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Pagination controls (frontend-only) */}
      {list.length > PAGE_SIZE && (
        <div className="mt-3 flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {startIdx + 1} -{" "}
            {Math.min(startIdx + PAGE_SIZE, list.length)} of {list.length}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
              disabled={currentPage === 0}
              className={`px-3 py-1 rounded border ${currentPage === 0 ? "opacity-40 cursor-not-allowed" : "hover:bg-slate-100/30"}`}
            >
              Previous
            </button>
            <div className="text-sm text-muted-foreground">
              Page {currentPage + 1} / {totalPages}
            </div>
            <button
              onClick={() =>
                setCurrentPage((p) => Math.min(totalPages - 1, p + 1))
              }
              disabled={currentPage >= totalPages - 1}
              className={`px-3 py-1 rounded border ${currentPage >= totalPages - 1 ? "opacity-40 cursor-not-allowed" : "hover:bg-slate-100/30"}`}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Jobs;
