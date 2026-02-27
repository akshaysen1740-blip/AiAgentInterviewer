import { Loader2 } from "lucide-react";

export function Loader({ text = "Loading..." }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin-slow text-primary" />
      <span className="text-sm text-muted-foreground">{text}</span>
    </div>
  );
}
