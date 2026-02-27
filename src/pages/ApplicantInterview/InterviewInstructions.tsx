import { useState } from "react";
import {
  Wifi, Sun, CreditCard, Camera, Clock, ShieldCheck, CheckCircle2, ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Props = {
  onStart: () => void;
};

const INSTRUCTIONS = [
  { icon: Wifi, title: "Stable internet connection", desc: "Use a reliable Wi-Fi or wired connection to avoid interruptions." },
  { icon: Sun, title: "Well-lit environment", desc: "Sit facing a light source. Avoid backlighting." },
  { icon: CreditCard, title: "Government ID ready", desc: "Keep your Aadhaar card and PAN card within reach." },
  { icon: Camera, title: "Allow camera & microphone", desc: "Your browser will ask for permission — please allow both." },
  { icon: Clock, title: "Cannot pause once started", desc: "The interview timer runs continuously. Complete it in one session." },
  { icon: ShieldCheck, title: "Private & secure", desc: "Your data is encrypted and used only for evaluation purposes." },
];

const InterviewInstructions = ({ onStart }: Props) => {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center px-4 py-12">
      {/* Subtle glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary/20 border border-primary/30 mb-4">
            <Camera className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">AI Video Interview</h1>
          <p className="mt-2 text-white/50 text-sm max-w-md mx-auto">
            Agentic AI Interview Platform — Please read and acknowledge all instructions before starting.
          </p>
        </div>

        {/* Instructions grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
          {INSTRUCTIONS.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-start gap-4 rounded-xl border border-white/10 bg-white/5 p-4 hover:bg-white/8 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 border border-primary/20">
                <Icon className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="text-xs text-white/45 mt-0.5 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Agreement */}
        <div
          onClick={() => setAgreed(!agreed)}
          className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer mb-6 transition-colors ${
            agreed ? "border-primary/40 bg-primary/10" : "border-white/15 bg-white/5 hover:bg-white/8"
          }`}
        >
          <div className={`mt-0.5 h-5 w-5 shrink-0 rounded flex items-center justify-center border transition-colors ${
            agreed ? "bg-primary border-primary" : "border-white/30"
          }`}>
            {agreed && <CheckCircle2 className="h-3.5 w-3.5 text-white" />}
          </div>
          <div>
            <p className="text-sm font-medium text-white">I understand and agree</p>
            <p className="text-xs text-white/45 mt-0.5">
              I confirm I have read all instructions, I am in a suitable environment, and I consent to this interview being recorded.
            </p>
          </div>
        </div>

        {/* Start Button */}
        <Button
          disabled={!agreed}
          onClick={onStart}
          className="w-full gap-2 h-12 text-base bg-primary hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          Start Interview <ChevronRight className="h-4 w-4" />
        </Button>

        <p className="text-center text-xs text-white/25 mt-4">
          Your session will be monitored and recorded for evaluation purposes.
        </p>
      </div>
    </div>
  );
};

export default InterviewInstructions;
