import { useState } from "react";
import { useLocation } from "wouter";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { api, getAnonymousId } from "@/lib/api";
import { FlaskConical, Copy, Check, RotateCcw, FolderOpen, Sparkles, User } from "lucide-react";

export function Navbar({ sessionId }: { sessionId?: string }) {
  const [location, setLocation] = useLocation();
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const anonId = getAnonymousId();

  const resetMutation = useMutation({
    mutationFn: () => api.resetDemo(),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      if (sessionId) {
        const stillExists = res.sessions.some((s) => s.id === sessionId);
        if (stillExists) {
          queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
        } else {
          setLocation("/workspace");
        }
      }
      toast({
        title: "Demo reset",
        description: `Restored ${res.count} pre-run scientific graphical abstracts.`,
      });
    },
    onError: (err: unknown) => {
      toast({
        title: "Reset failed",
        description: err instanceof Error ? err.message : "Could not reset demo data.",
        variant: "destructive",
      });
    },
  });

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header
      className="h-14 border-b border-border bg-card flex items-center px-4 gap-3 shrink-0"
      data-testid="navbar"
    >
      <button
        onClick={() => setLocation("/")}
        className="flex items-center gap-2 font-semibold text-foreground hover:opacity-80 transition-opacity cursor-pointer"
        data-testid="link-home"
      >
        <FlaskConical className="h-5 w-5 text-primary" />
        <span className="text-sm tracking-tight">GraphAbstract</span>
      </button>

      <Badge
        variant="secondary"
        className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium"
        data-testid="badge-demo-mode"
      >
        <Sparkles className="h-3 w-3 text-primary" />
        Demo Mode (Mock AI)
      </Badge>

      <div className="flex-1" />

      {location !== "/workspace" && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/workspace")}
          className="gap-1.5 text-xs"
          data-testid="button-nav-workspace"
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Workspace
        </Button>
      )}

      {sessionId && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopyLink}
          className="gap-1.5 text-xs"
          data-testid="button-copy-link"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Share Session"}
        </Button>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={() => resetMutation.mutate()}
        disabled={resetMutation.isPending}
        className="gap-1.5 text-xs"
        data-testid="button-reset-demo"
      >
        <RotateCcw className={`h-3.5 w-3.5 ${resetMutation.isPending ? "animate-spin" : ""}`} />
        Reset Demo
      </Button>

      <Badge
        variant="outline"
        className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-normal text-muted-foreground"
        title={`Guest ID: ${anonId}`}
        data-testid="badge-anonymous-guest"
      >
        <User className="h-3 w-3" />
        Anonymous Guest
      </Badge>
    </header>
  );
}
