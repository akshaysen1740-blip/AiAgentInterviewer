import {
  CheckCircle2,
  Download,
  Video,
  FileText,
  ShieldCheck,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  candidateData: any;
  interviewData: any;
};

const InterviewCompleted = ({ candidateData }: Props) => {
  const candidateName = candidateData?.name || "Candidate";

  const highlights = [
    {
      icon: ShieldCheck,
      label: "Identity Verified",
      sub: "Aadhaar & PAN confirmed",
      color: "text-emerald-400",
      bg: "bg-emerald-400/10 border-emerald-400/20",
    },
    {
      icon: Video,
      label: "Session Recorded",
      sub: "Video saved securely",
      color: "text-blue-400",
      bg: "bg-blue-400/10 border-blue-400/20",
    },
    {
      icon: FileText,
      label: "Responses Captured",
      sub: "All answers transcribed",
      color: "text-purple-400",
      bg: "bg-purple-400/10 border-purple-400/20",
    },
    {
      icon: Star,
      label: "AI Analysis Done",
      sub: "Report being generated",
      color: "text-amber-400",
      bg: "bg-amber-400/10 border-amber-400/20",
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col items-center justify-center px-4 py-16">
      {/* Glow effect */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center gap-8">
        {/* Icon */}
        <div className="relative flex items-center justify-center h-24 w-24">
          <div
            className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping"
            style={{ animationDuration: "2s" }}
          />
          <div className="relative h-24 w-24 rounded-full bg-emerald-400/10 border border-emerald-400/30 flex items-center justify-center">
            <CheckCircle2 className="h-11 w-11 text-emerald-400" />
          </div>
        </div>

        {/* Heading */}
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Interview Completed!
          </h1>
          <p className="text-white/50 text-sm max-w-sm">
            {candidateName !== "Candidate"
              ? `Great work, ${candidateName}! `
              : ""}
            Your interview has been submitted. Our AI is now analysing your
            responses.
          </p>
        </div>

        {/* Highlights grid */}
        <div className="grid grid-cols-2 gap-3 w-full">
          {highlights.map(({ icon: Icon, label, sub, color, bg }) => (
            <div
              key={label}
              className={`flex items-start gap-3 rounded-xl border p-4 ${bg}`}
            >
              <div className={`mt-0.5 shrink-0 ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{label}</p>
                <p className="text-xs text-white/40 mt-0.5">{sub}</p>
              </div>
            </div>
          ))}
        </div>

        {/* What's next */}
        <div className="w-full rounded-2xl border border-white/10 bg-white/5 p-6">
          <p className="text-xs uppercase tracking-wider text-white/40 mb-4">
            What happens next?
          </p>
          <ol className="space-y-3">
            {[
              "AI analyses your video and responses",
              "Recruiter reviews AI-generated report",
              "You will receive results via email within 48 hours",
            ].map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-3 text-sm text-white/70"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/50 text-xs font-bold mt-0.5">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>

        {/* Actions */}
        <div className="flex gap-3 w-full">
          <Button
            className="flex-1 gap-2 bg-emerald-500 hover:bg-emerald-600 text-white"
            onClick={() => window.close()}
          >
            Close Window
          </Button>
        </div>

        <p className="text-xs text-white/25 text-center">
          Interview ID: {Math.random().toString(36).slice(2, 10).toUpperCase()}{" "}
          · {new Date().toLocaleDateString()}
        </p>
      </div>
    </div>
  );
};

export default InterviewCompleted;
