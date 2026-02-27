import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getAudioAnalysis,
  getCandidates,
  getVideoAnalysis,
} from "@/services/candidatesService";
import { Loader } from "@/components/Loader";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Download } from "lucide-react";
import jsPDF from "jspdf"; // npm install jspdf

type ApiCandidate = {
  application_id?: number | string;
  applicant_id?: number | string;
  applicant_name?: string;
  email?: string;
  phone?: string;
  jd_id?: string;
  jd_designation?: string;
  interview_link?: string | null;
  status?: string;
  video_analysis?: any;
  audio_analysis?: any;
  warnings?: string[];
  is_expired?: boolean;
  current_status?: string;
};

const Candidates = () => {
  const [isLeaving, setIsLeaving] = useState(false);
  const [candidates, setCandidates] = useState<ApiCandidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const statusVariant = {
    Completed: "success",
    Processing: "warning",
    Initiated: "initiated",
    "Not-Initiated": "notInitiated",
  };

  useEffect(() => {
    let mounted = true;
    const fetchCandidates = async () => {
      try {
        const payload = await getCandidates();
        if (!mounted) return;
        if (Array.isArray(payload)) setCandidates(payload as ApiCandidate[]);
        else setCandidates([]);
      } catch (err: any) {
        console.error("Failed to load candidates:", err);
        if (mounted) setError(err?.message || "Failed to load candidates");
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchCandidates();
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownloadAnalysis = async (
    applicationId: string | number,
    apiFn: (id: string | number) => Promise<any>,
    filename: string,
  ) => {
    try {
      const data = await apiFn(applicationId);
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });
      const W = 210;
      const MARGIN = 16;
      const CONTENT_W = W - MARGIN * 2;
      let y = 0;

      // ── Colors ──────────────────────────────────────────
      const COLOR = {
        primary: [37, 99, 235] as [number, number, number], // blue-600
        dark: [15, 23, 42] as [number, number, number], // slate-900
        medium: [71, 85, 105] as [number, number, number], // slate-500
        light: [148, 163, 184] as [number, number, number], // slate-400
        bg: [241, 245, 249] as [number, number, number], // slate-100
        white: [255, 255, 255] as [number, number, number],
        success: [22, 163, 74] as [number, number, number], // green-600
        warning: [202, 138, 4] as [number, number, number], // yellow-600
        danger: [220, 38, 38] as [number, number, number], // red-600
        border: [226, 232, 240] as [number, number, number], // slate-200
        headerBg: [15, 23, 42] as [number, number, number], // slate-900
      };

      const checkPage = (needed = 12) => {
        if (y + needed > 275) {
          doc.addPage();
          drawPageFooter();
          y = 20;
        }
      };

      const setColor = (rgb: [number, number, number]) =>
        doc.setTextColor(rgb[0], rgb[1], rgb[2]);

      const setFill = (rgb: [number, number, number]) =>
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);

      const setDraw = (rgb: [number, number, number]) =>
        doc.setDrawColor(rgb[0], rgb[1], rgb[2]);

      const riskColor = (level: string): [number, number, number] => {
        if (level === "high") return COLOR.danger;
        if (level === "moderate") return COLOR.warning;
        return COLOR.success;
      };

      // ── Page Footer ──────────────────────────────────────
      const drawPageFooter = () => {
        const pageCount = (doc as any).internal.getNumberOfPages();
        doc.setPage(pageCount);
        setFill(COLOR.bg);
        doc.rect(0, 285, 210, 12, "F");
        doc.setFontSize(7.5);
        setColor(COLOR.light);
        doc.setFont("helvetica", "normal");
        doc.text("Confidential — AI Interview Analysis Report", MARGIN, 291);
        doc.text(`Page ${pageCount}`, W - MARGIN, 291, { align: "right" });
      };

      // ── Cover Header ─────────────────────────────────────
      setFill(COLOR.headerBg);
      doc.rect(0, 0, 210, 48, "F");

      // accent bar
      setFill(COLOR.primary);
      doc.rect(0, 0, 5, 48, "F");

      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      setColor(COLOR.white);
      const title = filename
        .replace(/-/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
      doc.text(title, 14, 20);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      setColor(COLOR.light);
      doc.text(`Application ID: ${applicationId}`, 14, 29);
      doc.text(
        `Generated: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`,
        14,
        36,
      );
      doc.text(`Report Type: Automated AI Evaluation`, 14, 43);

      y = 58;

      // ── Helper: Section Header ────────────────────────────
      const sectionHeader = (label: string, icon = "") => {
        checkPage(16);
        setFill(COLOR.primary);
        doc.rect(MARGIN, y, 4, 8, "F");
        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        setColor(COLOR.dark);
        doc.text(`${icon}${label}`.trim(), MARGIN + 7, y + 5.8);
        y += 12;
        setDraw(COLOR.border);
        doc.setLineWidth(0.3);
        doc.line(MARGIN, y - 2, W - MARGIN, y - 2);
        y += 2;
      };

      // ── Helper: Key-Value Row ─────────────────────────────
      const kvRow = (key: string, value: string, highlight = false) => {
        checkPage(10);
        if (highlight) {
          setFill(COLOR.bg);
          doc.roundedRect(MARGIN, y - 1, CONTENT_W, 8, 1, 1, "F");
        }
        doc.setFontSize(8.5);
        doc.setFont("helvetica", "bold");
        setColor(COLOR.medium);
        doc.text(key, MARGIN + 3, y + 4.5);

        doc.setFont("helvetica", "normal");
        setColor(COLOR.dark);
        const lines = doc.splitTextToSize(value, CONTENT_W - 55);
        doc.text(lines, MARGIN + 52, y + 4.5);
        y += Math.max(8, lines.length * 5) + 2;
      };

      // ── Helper: Score Bar ─────────────────────────────────
      const scoreBar = (
        label: string,
        score: number,
        maxScore: number,
        color: [number, number, number],
      ) => {
        checkPage(12);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        setColor(COLOR.medium);
        doc.text(label, MARGIN + 3, y + 4);

        const barX = MARGIN + 50;
        const barW = CONTENT_W - 65;
        const barH = 4;

        // background
        setFill(COLOR.border);
        doc.roundedRect(barX, y + 1, barW, barH, 1, 1, "F");

        // fill
        setFill(color);
        const fillW = (score / maxScore) * barW;
        if (fillW > 0) doc.roundedRect(barX, y + 1, fillW, barH, 1, 1, "F");

        // label
        doc.setFont("helvetica", "bold");
        setColor(COLOR.dark);
        doc.text(`${score}/${maxScore}`, barX + barW + 3, y + 4.5);
        y += 9;
      };

      // ── Helper: Badge ─────────────────────────────────────
      const badge = (
        text: string,
        color: [number, number, number],
        x: number,
        yPos: number,
      ) => {
        const bw = doc.getTextWidth(text) + 6;
        setFill([...color.map((c) => Math.min(255, c + 180))] as [
          number,
          number,
          number,
        ]);
        doc.roundedRect(x, yPos - 4, bw, 6, 1, 1, "F");
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        setColor(color);
        doc.text(text.toUpperCase(), x + 3, yPos);
      };

      // ── RENDER BASED ON DATA SHAPE ────────────────────────

      const result = data?.result ?? data;

      // ── Overall Scores ─────────────────────────────────────
      if (result?.overall) {
        sectionHeader("Overall Performance");
        const o = result.overall;

        setFill(COLOR.bg);
        doc.roundedRect(MARGIN, y, CONTENT_W, 32, 2, 2, "F");
        y += 6;

        scoreBar(
          "Technical Score",
          o.technical_average_out_of_5 ?? 0,
          5,
          COLOR.primary,
        );
        scoreBar(
          "Communication Score",
          o.communication_average_out_of_5 ?? 0,
          5,
          [139, 92, 246],
        );

        doc.setFontSize(8);
        setColor(COLOR.medium);
        doc.text(
          `Technical: ${o.technical_percent ?? 0}%   |   Communication: ${o.communication_percent ?? 0}%`,
          MARGIN + 3,
          y + 2,
        );
        y += 10;
      }

      // ── Decision ─────────────────────────────────────────
      if (result?.decision) {
        checkPage(20);
        const d = result.decision;
        const isAccept = d.final_status === "Accept";
        const statusColor = isAccept ? COLOR.success : COLOR.danger;

        setFill(
          isAccept
            ? ([220, 252, 231] as [number, number, number])
            : ([254, 226, 226] as [number, number, number]),
        );
        doc.roundedRect(MARGIN, y, CONTENT_W, 18, 2, 2, "F");

        setDraw(statusColor);
        doc.setLineWidth(0.5);
        doc.roundedRect(MARGIN, y, CONTENT_W, 18, 2, 2, "S");

        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        setColor(statusColor);
        doc.text(`Final Decision: ${d.final_status}`, MARGIN + 6, y + 7);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        setColor(COLOR.medium);
        doc.text(`Overall Score: ${d.final_percent ?? 0}%`, MARGIN + 6, y + 13);
        y += 24;
      }

      // ── Fraud & Risk ───────────────────────────────────────
      if (result?.fraud_and_risk) {
        sectionHeader("Fraud & Risk Assessment");
        const fr = result.fraud_and_risk;
        const rc = riskColor(fr.risk_level ?? "");

        kvRow("Risk Level", fr.risk_level?.toUpperCase() ?? "—");
        kvRow("Fraud Risk Index", `${fr.fraud_risk_index_percent ?? 0}%`);

        if (Array.isArray(fr.observations) && fr.observations.length > 0) {
          checkPage(10);
          doc.setFontSize(8.5);
          doc.setFont("helvetica", "bold");
          setColor(COLOR.medium);
          doc.text("Observations:", MARGIN + 3, y + 4);
          y += 8;

          fr.observations.forEach((obs: string) => {
            checkPage(8);
            setFill(COLOR.bg);
            doc.roundedRect(MARGIN + 3, y - 1, CONTENT_W - 6, 7, 1, 1, "F");
            setFill(rc);
            doc.circle(MARGIN + 7, y + 2.5, 1, "F");
            doc.setFont("helvetica", "normal");
            setColor(COLOR.dark);
            const lines = doc.splitTextToSize(obs, CONTENT_W - 16);
            doc.text(lines, MARGIN + 10, y + 3.5);
            y += lines.length * 5 + 3;
          });
          y += 2;
        }
      }

      // ── Summary ────────────────────────────────────────────
      if (result?.summary) {
        sectionHeader("Summary");
        checkPage(20);
        setFill(COLOR.bg);
        const summaryLines = doc.splitTextToSize(result.summary, CONTENT_W - 8);
        const boxH = summaryLines.length * 5 + 8;
        doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 2, 2, "F");
        setFill(COLOR.primary);
        doc.rect(MARGIN, y, 3, boxH, "F");

        doc.setFontSize(8.5);
        doc.setFont("helvetica", "italic");
        setColor(COLOR.dark);
        doc.text(summaryLines, MARGIN + 7, y + 6);
        y += boxH + 8;
      }

      // ── Questions Breakdown ────────────────────────────────
      if (Array.isArray(result?.questions) && result.questions.length > 0) {
        sectionHeader("Question-by-Question Breakdown");

        result.questions.forEach((q: any, idx: number) => {
          checkPage(50);

          // Question card header
          setFill(COLOR.dark);
          doc.roundedRect(MARGIN, y, CONTENT_W, 9, 1.5, 1.5, "F");
          doc.setFontSize(9);
          doc.setFont("helvetica", "bold");
          setColor(COLOR.white);
          doc.text(`Question ${q.question_id ?? idx + 1}`, MARGIN + 4, y + 6);

          // risk badge on right
          const rc = riskColor(q.risk_flag ?? "low");
          badge(q.risk_flag ?? "low", rc, W - MARGIN - 22, y + 6);
          y += 12;

          // scores
          scoreBar("Technical", q.technical_score ?? 0, 5, COLOR.primary);
          scoreBar(
            "Communication",
            q.communication_score ?? 0,
            5,
            [139, 92, 246],
          );
          y += 1;

          // reasons
          const reasons = [
            { label: "Technical Note", text: q.technical_reason },
            { label: "Communication Note", text: q.communication_reason },
            { label: "Risk Note", text: q.risk_reason },
          ];

          reasons.forEach(({ label, text }) => {
            if (!text) return;
            checkPage(10);
            doc.setFontSize(7.5);
            doc.setFont("helvetica", "bold");
            setColor(COLOR.medium);
            doc.text(`${label}:`, MARGIN + 3, y + 3.5);
            doc.setFont("helvetica", "normal");
            setColor(COLOR.dark);
            const lines = doc.splitTextToSize(text, CONTENT_W - 38);
            doc.text(lines, MARGIN + 33, y + 3.5);
            y += lines.length * 4.5 + 3;
          });

          y += 5;
          setDraw(COLOR.border);
          doc.setLineWidth(0.2);
          doc.line(MARGIN, y - 2, W - MARGIN, y - 2);
          y += 3;
        });
      }

      // ── Generic fallback for other JSON shapes ──────────────
      if (!result?.questions && !result?.overall) {
        const renderGeneric = (key: string, value: any, depth = 0) => {
          const indent = MARGIN + depth * 5;
          checkPage(8);
          if (Array.isArray(value)) {
            doc.setFontSize(8.5);
            doc.setFont("helvetica", "bold");
            setColor(COLOR.medium);
            doc.text(`${key}:`, indent, y + 4);
            y += 7;
            value.forEach((item, i) => {
              if (typeof item === "object") {
                Object.entries(item).forEach(([k, v]) =>
                  renderGeneric(k, v, depth + 1),
                );
              } else {
                checkPage(6);
                doc.setFont("helvetica", "normal");
                setColor(COLOR.dark);
                const lines = doc.splitTextToSize(
                  `• ${item}`,
                  CONTENT_W - depth * 5,
                );
                doc.text(lines, indent + 3, y + 4);
                y += lines.length * 5 + 1;
              }
            });
          } else if (typeof value === "object" && value !== null) {
            doc.setFontSize(9);
            doc.setFont("helvetica", "bold");
            setColor(COLOR.dark);
            doc.text(`${key}:`, indent, y + 4);
            y += 7;
            Object.entries(value).forEach(([k, v]) =>
              renderGeneric(k, v, depth + 1),
            );
          } else {
            kvRow(key, String(value ?? "—"), depth % 2 === 0);
          }
        };
        Object.entries(data).forEach(([k, v]) => renderGeneric(k, v));
      }

      // ── Footer on all pages ────────────────────────────────
      const totalPages = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        setFill(COLOR.bg);
        doc.rect(0, 285, 210, 12, "F");
        doc.setFontSize(7.5);
        setColor(COLOR.light);
        doc.setFont("helvetica", "normal");
        doc.text("Confidential — AI Interview Analysis Report", MARGIN, 291);
        doc.text(`Page ${i} of ${totalPages}`, W - MARGIN, 291, {
          align: "right",
        });
      }

      doc.save(`${filename}-${applicationId}.pdf`);
    } catch (error) {
      console.error("Failed to download:", error);
    }
  };

  const handleCopy = (link) => {
    navigator.clipboard.writeText(link);
    setCopied(true);
    toast({
      title: "Link Copied",
    });

    setTimeout(() => setCopied(false), 1500);
  };

  const openApplicantDetail = (applicationId: string | number) => {
    // play leave animation then navigate
    setIsLeaving(true);
    setTimeout(() => navigate(`/candidates/${applicationId}`), 220);
  };

  const list: ApiCandidate[] = candidates.length ? candidates : [];

  // Pagination (frontend-only, static)
  const PAGE_SIZE = 10;
  const [currentPage, setCurrentPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const startIdx = currentPage * PAGE_SIZE;
  const paged = list.slice(startIdx, startIdx + PAGE_SIZE);

  console.log(paged, "paged");
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader text="Loading candidates..." />
      </div>
    );
  }

  return (
    <div
      className={`space-y-6 transition-transform duration-200 ${isLeaving ? "opacity-0 -translate-x-4" : "opacity-100 translate-x-0"}`}
    >
      <div>
        <h2 className="text-2xl font-bold text-foreground">
          Applicant Details List
        </h2>
        <p className="text-sm text-muted-foreground">
          View and manage candidate profiles
        </p>
      </div>
      {/* Detail page navigation (opens new page) */}

      {loading && (
        <p className="text-sm text-muted-foreground">Loading candidates…</p>
      )}
      {error && <p className="text-sm text-destructive">Error: {error}</p>}

      <div className="rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="bg-slate-700 text-slate-100">
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Application ID
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                  Applicant Name
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Email
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  JD ID
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Designation
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Video Analysis
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Text Analysis
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Interview Link
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Status
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Warnings
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Ai Analysis Status
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider">
                  Expiry
                </th>
                <th className="px-5 py-3.5 text-center text-xs font-semibold uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paged.map((c, idx) => {
                const applicationId =
                  c.application_id ?? c.applicant_id ?? `local-${idx}`;
                const name = c.applicant_name ?? "—";
                const email = c.email ?? "—";
                const phone = c.phone ?? "—";
                const jdId = c.jd_id ?? "—";
                const designation = c.jd_designation ?? "—";
                const interview_link = c.interview_link ?? "—";
                const status = c.status ?? "—";
                const warningsCount = Array.isArray(c.warnings)
                  ? c.warnings.length
                  : 0;
                const isExpired = c.is_expired;
                const aianalysis = c.current_status ?? "—";

                return (
                  <tr
                    key={String(applicationId)}
                    className={`transition-colors hover:bg-slate-50 ${idx % 2 === 0 ? "bg-white" : "bg-slate-50/50"}`}
                  >
                    <td className="px-5 py-3.5 text-muted-foreground font-medium">
                      {applicationId}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-foreground">
                      {name}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {email}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {phone}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {jdId}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {designation}
                    </td>{" "}
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <button
                        onClick={() =>
                          handleDownloadAnalysis(
                            applicationId,
                            getVideoAnalysis,
                            "video-analysis",
                          )
                        }
                        className="hover:text-foreground transition-colors"
                        title="Download Video Analysis"
                      >
                        <Download size={16} />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <button
                        onClick={() =>
                          handleDownloadAnalysis(
                            applicationId,
                            getAudioAnalysis,
                            "audio-analysis",
                          )
                        }
                        className="hover:text-foreground transition-colors"
                        title="Download Audio Analysis"
                      >
                        <Download size={16} />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <span
                        className="cursor-pointer hover:text-foreground transition-colors"
                        onClick={() => handleCopy(interview_link)}
                        title="Click to copy link"
                      >
                        Copy interview link
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <Badge variant={statusVariant[status] || "default"}>
                        {status}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {warningsCount}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {aianalysis}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {isExpired ? "Expired" : "Active"}
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      <button
                        title="View details"
                        onClick={() => openApplicantDetail(applicationId)}
                        className="inline-flex items-center justify-center rounded-md px-2 py-1 hover:bg-slate-100/60"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5 text-slate-700"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!loading && list.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-10 text-center text-muted-foreground"
                  >
                    No candidates found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Pagination controls (frontend only) */}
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

export default Candidates;
