import { useAuth } from "@/contexts/AuthContext";
import { BrainCircuit } from "lucide-react";

export function Navbar({ title }: { title: string }) {
  const { user } = useAuth();

  return (
    <header className="flex h-16 items-center justify-between border-b border-navbar-border bg-navbar px-6">
      <div className="flex items-center gap-2">
        <BrainCircuit className="h-5 w-5 text-primary" />
        <h1 className="text-lg font-semibold text-foreground">{title}</h1>
      </div>
      {user && (
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.role}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {user.name.split(" ").map((n) => n[0]).join("")}
          </div>
        </div>
      )}
    </header>
  );
}
