import { useState, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Plus,
  FlaskConical,
  FileText,
  Image as ImageIcon,
  Upload,
  Loader2,
  Sparkles,
} from "lucide-react";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function isValidManuscript(file: File): boolean {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || name.endsWith(".docx") || name.endsWith(".txt")) {
    return true;
  }
  return [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ].includes(file.type);
}

export default function Workspace() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dragOver, setDragOver] = useState(false);

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: () => api.listSessions(),
  });

  const createBlankSession = useMutation({
    mutationFn: () => api.createSession(),
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      setLocation(`/session/${session.id}`);
    },
    onError: (err: unknown) => {
      toast({
        title: "Error",
        description: err instanceof Error ? err.message : "Failed to create session",
        variant: "destructive",
      });
    },
  });

  const quickUploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const created = await api.createSession();
      await api.uploadManuscript(created.id, file);
      const generated = await api.generateAbstract(created.id);
      return generated;
    },
    onSuccess: (session) => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast({
        title: "Graphical abstract generated",
        description: `Created "${session.title || session.documentName || "Session"}" (v1).`,
      });
      setLocation(`/session/${session.id}`);
    },
    onError: (err: unknown) => {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Could not process manuscript.",
        variant: "destructive",
      });
    },
  });

  const handleQuickFile = useCallback(
    (file: File) => {
      if (!isValidManuscript(file)) {
        toast({
          title: "Unsupported file",
          description: "Please upload a .pdf, .docx, or .txt manuscript.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast({
          title: "File too large",
          description: "Maximum manuscript size in local PoC mode is 15 MB.",
          variant: "destructive",
        });
        return;
      }
      quickUploadMutation.mutate(file);
    },
    [quickUploadMutation, toast],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleQuickFile(file);
    },
    [handleQuickFile],
  );

  const isBusy = createBlankSession.isPending || quickUploadMutation.isPending;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-foreground" data-testid="text-workspace-title">
              My Sessions
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Explore pre-run scientific graphical abstracts or upload a new manuscript
            </p>
          </div>
          <Button
            onClick={() => createBlankSession.mutate()}
            disabled={isBusy}
            data-testid="button-new-session"
          >
            <Plus className="h-4 w-4 mr-1.5" />
            New Session
          </Button>
        </div>

        {/* Quick Upload Dropzone */}
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors bg-card ${
            dragOver ? "border-primary bg-primary/5" : "border-border"
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          data-testid="workspace-upload-dropzone"
        >
          {quickUploadMutation.isPending ? (
            <div className="flex flex-col items-center py-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
              <p className="text-sm font-medium text-foreground">
                Parsing manuscript &amp; synthesizing 1200×1200 abstract...
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Mock AI engine is extracting structure and rendering SVG
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <Upload className="h-8 w-8 text-muted-foreground/50 mb-3" />
              <h2 className="text-sm font-semibold text-foreground mb-1">
                Upload a manuscript to generate a graphical abstract
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                Drag and drop a PDF, DOCX, or TXT file (up to 15 MB), or click to browse
              </p>
              <label>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleQuickFile(file);
                    e.target.value = "";
                  }}
                  disabled={isBusy}
                  data-testid="input-workspace-upload"
                />
                <Button variant="outline" size="sm" asChild disabled={isBusy}>
                  <span className="cursor-pointer">Choose Manuscript File</span>
                </Button>
              </label>
            </div>
          )}
        </div>

        {/* Sessions Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : !sessions || sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <FlaskConical className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <h2 className="text-lg font-medium text-foreground mb-1">No sessions yet</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Upload a manuscript above or click Reset Demo to restore sample abstracts
            </p>
            <Button
              onClick={() => createBlankSession.mutate()}
              disabled={isBusy}
              data-testid="button-new-session-empty"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              New Session
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sessions.map((session) => {
              const latest =
                session.iterations.length > 0
                  ? session.iterations[session.iterations.length - 1]
                  : null;
              return (
                <Card
                  key={session.id}
                  className="cursor-pointer hover:border-primary/40 transition-colors flex flex-col overflow-hidden"
                  onClick={() => setLocation(`/session/${session.id}`)}
                  data-testid={`card-session-${session.id}`}
                >
                  {latest && (
                    <div className="h-36 w-full bg-muted/40 border-b border-border flex items-center justify-center p-2 overflow-hidden">
                      <img
                        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(latest.svgMarkup)}`}
                        alt={session.title || session.documentName || "Graphical Abstract Preview"}
                        className="h-full w-auto object-contain rounded shadow-xs"
                      />
                    </div>
                  )}
                  <CardHeader className="pb-3 flex-1">
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        {session.hasDocument ? (
                          <FileText className="h-4 w-4 text-primary shrink-0" />
                        ) : (
                          <FlaskConical className="h-4 w-4 text-muted-foreground shrink-0" />
                        )}
                        <CardTitle className="text-sm truncate">
                          {session.title || session.documentName || "Untitled Session"}
                        </CardTitle>
                      </div>
                      {session.isSeeded && (
                        <Badge variant="secondary" className="text-[10px] shrink-0 gap-1">
                          <Sparkles className="h-2.5 w-2.5" />
                          Demo
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs space-y-1">
                      {session.documentName && (
                        <span className="block truncate text-muted-foreground">
                          {session.documentName}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <ImageIcon className="h-3 w-3" />
                        {session.iterations.length} version
                        {session.iterations.length !== 1 ? "s" : ""}
                      </span>
                      <span className="block">
                        Created {new Date(session.createdAt).toLocaleDateString()}
                      </span>
                    </CardDescription>
                  </CardHeader>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
