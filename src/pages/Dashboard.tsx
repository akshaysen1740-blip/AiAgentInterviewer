import {
  Users,
  Briefcase,
  FileText,
  Clock,
  XCircle,
  UserCheck,
} from "lucide-react";
import dashboardService, {
  DashboardResponse,
  RecentApplicant,
  RecentJobOpening,
} from "@/services/dashboardService";
import { useEffect, useState } from "react";

/* ─── animations ──────────────────────────────────────────────────────────── */
const animStyles = `
@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
}
@keyframes countPop {
  from { opacity: 0; transform: translateY(6px) scale(0.88); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}
.tile-enter { animation: fadeSlideUp 0.45s cubic-bezier(0.22,1,0.36,1) both; }
.count-pop  { animation: countPop 0.5s cubic-bezier(0.22,1,0.36,1) 0.2s both; }
.row-enter  { animation: fadeSlideUp 0.35s cubic-bezier(0.22,1,0.36,1) both; }
`;

/* ─── helpers ─────────────────────────────────────────────────────────────── */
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

const STAGE_BADGE: Record<string, string> = {
  Initiated: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  Completed: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
  "Not-Initiated": "bg-white/5 text-white/50 border border-white/10",
};

/* ─── component ───────────────────────────────────────────────────────────── */
const Dashboard = () => {
  const [dashData, setDashData] = useState<DashboardResponse | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await dashboardService.getDashboardSummary();
        if (!mounted) return;
        setDashData(res);
        setLoaded(true);
      } catch (err) {
        console.error("Dashboard load error:", err);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const t = dashData?.tiles;

  const tiles = [
    {
      title: "Active Job Posts",
      value: t?.active_job_posts,
      icon: Briefcase,
      g: "from-sky-500/15",
      b: "border-sky-500/20",
      ib: "bg-sky-500/10",
      ic: "text-sky-400",
      delay: "0ms",
    },
    {
      title: "Open Positions",
      value: t?.open_positions,
      icon: FileText,
      g: "from-violet-500/15",
      b: "border-violet-500/20",
      ib: "bg-violet-500/10",
      ic: "text-violet-400",
      delay: "60ms",
    },
    {
      title: "Total Applicants",
      value: t?.total_applicants,
      icon: Users,
      g: "from-emerald-500/15",
      b: "border-emerald-500/20",
      ib: "bg-emerald-500/10",
      ic: "text-emerald-400",
      delay: "120ms",
    },
    {
      title: "Invited Candidates",
      value: t?.invited_candidates,
      icon: UserCheck,
      g: "from-amber-500/15",
      b: "border-amber-500/20",
      ib: "bg-amber-500/10",
      ic: "text-amber-400",
      delay: "180ms",
    },
    {
      title: "Interviews In Progress",
      value: t?.interviews_in_progress,
      icon: Clock,
      g: "from-blue-500/15",
      b: "border-blue-500/20",
      ib: "bg-blue-500/10",
      ic: "text-blue-400",
      delay: "240ms",
    },
    {
      title: "Expired Interviews",
      value: t?.expired_interviews,
      icon: XCircle,
      g: "from-rose-500/15",
      b: "border-rose-500/20",
      ib: "bg-rose-500/10",
      ic: "text-rose-400",
      delay: "300ms",
    },
  ];

  const applicants: RecentApplicant[] = (
    dashData?.recent_applicants ?? []
  ).slice(0, 10);
  const jobOpenings: RecentJobOpening[] = (
    dashData?.recent_job_openings ?? []
  ).slice(0, 10);

  return (
    <>
      <style>{animStyles}</style>
      <div className="space-y-7">
        {/* ── Header ── */}
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Recruitment pipeline overview
          </p>
        </div>

        {/* ── Tiles ── */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {tiles.map((tile) => (
            <div
              key={tile.title}
              className={`tile-enter relative overflow-hidden rounded-xl border bg-gradient-to-b ${tile.g} via-transparent to-transparent ${tile.b} p-4 transition-transform duration-200 hover:scale-[1.025] hover:shadow-md cursor-default select-none`}
              style={{ animationDelay: tile.delay }}
            >
              {/* glow orb */}
              <div
                className={`pointer-events-none absolute -right-5 -top-5 h-16 w-16 rounded-full blur-2xl ${tile.ib} opacity-50`}
              />

              <div className="relative flex items-start justify-between gap-1">
                <p className="text-xs font-medium leading-snug text-muted-foreground pr-1">
                  {tile.title}
                </p>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tile.ib}`}
                >
                  <tile.icon className={`h-3.5 w-3.5 ${tile.ic}`} />
                </span>
              </div>

              <p
                className="count-pop relative mt-3 text-3xl font-bold tabular-nums text-foreground"
                style={{ animationDelay: tile.delay }}
              >
                {loaded ? (
                  (tile.value ?? 0)
                ) : (
                  <span className="inline-block h-7 w-10 animate-pulse rounded-md bg-muted" />
                )}
              </p>
            </div>
          ))}
        </div>

        {/* ── Tables ── */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Recent Applicants */}
          <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-card-foreground">
                  Recent Applicants
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Latest 10 submissions
                </p>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {applicants.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              {applicants.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground">
                  <Users className="h-8 w-8 opacity-25" />
                  <p className="text-sm">No recent applicants</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3">Full Name</th>
                      <th className="px-5 py-3">Designation</th>
                      <th className="px-5 py-3">Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applicants.map((app, i) => (
                      <tr
                        key={i}
                        className="row-enter border-b border-border/40 transition-colors hover:bg-muted/25 last:border-0"
                        style={{ animationDelay: `${i * 35}ms` }}
                      >
                        <td className="px-5 py-3 font-medium text-foreground whitespace-nowrap">
                          {app.full_name}
                        </td>
                        <td className="max-w-[180px] truncate px-5 py-3 text-muted-foreground">
                          {app.designation}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${app.stage}`}
                          >
                            {app.stage}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Recent Job Openings */}
          <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-card-foreground">
                  Recent Job Openings
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Latest 10 postings
                </p>
              </div>
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
                {jobOpenings.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              {jobOpenings.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground">
                  <Briefcase className="h-8 w-8 opacity-25" />
                  <p className="text-sm">No recent job openings</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/20 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      <th className="px-5 py-3">Designation</th>
                      <th className="px-5 py-3">Start Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobOpenings.map((job, i) => (
                      <tr
                        key={i}
                        className="row-enter border-b border-border/40 transition-colors hover:bg-muted/25 last:border-0"
                        style={{ animationDelay: `${i * 35}ms` }}
                      >
                        <td className="px-5 py-3 font-medium text-foreground whitespace-nowrap">
                          {job.designation}
                        </td>
                        <td className="px-5 py-3 text-muted-foreground whitespace-nowrap">
                          {fmtDate(job.start_date)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Dashboard;
