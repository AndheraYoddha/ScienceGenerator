import { useState, useCallback } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { downloadPngFromSvg, downloadSvg } from "@/lib/exportImage";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import {
  Upload,
  Sparkles,
  Wand2,
  Download,
  FileText,
  Clock,
  ShieldAlert,
  Loader2,
  ArrowLeft,
} from "lucide-react";

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

const REFINE_PRESETS = [
  "Simplify layout",
  "High contrast palette",
  "Dark slate theme",
  "Larger labels",
  "Emphasize quantitative results",
];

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

export default function SessionPage() {
  const [, params] = useRoute("/session/:id");
  const [, setLocation] = useLocation();
  const sessionId = params?.id || "";
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: session, isLoading } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: () => api.getSession(sessionId),
    enabled: Boolean(sessionId),
  });

  const [selectedIteration, setSelectedIteration] = useState<number | null>(null);
  const [refinePrompt, setRefinePrompt] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["session", sessionId] });
    queryClient.invalidateQueries({ queryKey: ["sessions"] });
  }, [queryClient, sessionId]);

  const uploadDoc = useMutation({
    mutationFn: (file: File) => api.uploadManuscript(sessionId, file),
    onSuccess: () => {
      invalidate();
      setSelectedIteration(null);
      toast({
        title: "Manuscript processed",
        description: "Ready to generate your 1200×1200 graphical abstract.",
      });
    },
    onError: (err: unknown) => {
      toast({
        title: "Upload failed",
        description: err instanceof Error ? err.message : "Failed to upload manuscript.",
        variant: "destructive",
      });
    },
  });

  const generateAbstract = useMutation({
    mutationFn: () => api.generateAbstract(sessionId),
    onSuccess: () => {
      invalidate();
      setSelectedIteration(null);
      toast({
        title: "Abstract generated",
        description: "Your 1200×1200 SVG graphical abstract is ready.",
      });
    },
    onError: (err: unknown) => {
      toast({
        title: "Generation failed",
        description: err instanceof Error ? err.message : "Failed to generate abstract.",
        variant: "destructive",
      });
    },
  });

  const refineAbstract = useMutation({
    mutationFn: (prompt: string) => api.refineAbstract(sessionId, prompt),
    onSuccess: () => {
      invalidate();
      setRefinePrompt("");
      setSelectedIteration(null);
      toast({
        title: "Abstract refined",
        description: "Added a new version to the iteration history.",
      });
    },
    onError: (err: unknown) => {
      toast({
        title: "Refinement failed",
        description: err instanceof Error ? err.message : "Failed to refine abstract.",
        variant: "destructive",
      });
    },
  });

  const handleFileUpload = useCallback(
    (file: File) => {
      if (!isValidManuscript(file)) {
        toast({
          title: "Invalid file",
          description: "Only PDF, DOCX, and TXT files are supported.",
          variant: "destructive",
        });
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast({
          title: "File too large",
          description: "Maximum file size is 15 MB.",
          variant: "destructive",
        });
        return;
      }
      uploadDoc.mutate(file);
    },
    [uploadDoc, toast],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFileUpload(file);
    },
    [handleFileUpload],
  );

  const iterations = session?.iterations ?? [];
  const currentIdx =
    selectedIteration !== null && selectedIteration < iterations.length
      ? selectedIteration
      : iterations.length > 0
        ? iterations.length - 1
        : null;
  const currentImage = currentIdx !== null ? iterations[currentIdx] : null;
  const hasDocument = session?.hasDocument ?? false;
  const isBusy =
    uploadDoc.isPending || generateAbstract.isPending || refineAbstract.isPending;

  const handleDownloadSvg = () => {
    if (!currentImage || currentIdx === null) return;
    downloadSvg(
      currentImage.svgMarkup,
      `graphical-abstract-v${currentIdx + 1}.svg`,
    );
  };

  const handleDownloadPng = async () => {
    if (!currentImage || currentIdx === null) return;
    setIsExportingPng(true);
    try {
      await downloadPngFromSvg(
        currentImage.svgMarkup,
        `graphical-abstract-v${currentIdx + 1}.png`,
        1200,
      );
      toast({
        title: "PNG exported",
        description: "Saved 1200×1200 PNG rendered via HTML5 Canvas.",
      });
    } catch (err: unknown) {
      toast({
        title: "Export failed",
        description: err instanceof Error ? err.message : "Could not export PNG.",
        variant: "destructive",
      });
    } finally {
      setIsExportingPng(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar sessionId={sessionId} />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Navbar />
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center space-y-3">
            <ShieldAlert className="h-12 w-12 text-muted-foreground/40 mx-auto" />
            <h2 className="text-lg font-medium">Session not found</h2>
            <p className="text-sm text-muted-foreground">
              This session may have been deleted or reset.
            </p>
            <Button variant="outline" size="sm" onClick={() => setLocation("/workspace")}>
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
              Back to Workspace
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar sessionId={sessionId} />

      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Panel — Session & Version History */}
        <div className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-border bg-card p-4 flex flex-col gap-4 shrink-0 overflow-hidden">
          <div className="shrink-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Session
              </h3>
              {session.isSeeded && (
                <Badge variant="secondary" className="text-[10px]">
                  Pre-run Demo
                </Badge>
              )}
            </div>
            <p className="text-xs font-medium text-foreground line-clamp-2">
              {session.title || "Untitled Session"}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1 font-mono" data-testid="text-session-id">
              {session.id.substring(0, 8)}...
            </p>
            {session.documentName && (
              <div className="flex items-center gap-1.5 mt-2">
                <FileText className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="text-xs text-foreground truncate" data-testid="text-doc-name">
                  {session.documentName}
                </span>
              </div>
            )}
          </div>

          <Separator className="shrink-0" />

          <div className="flex-1 min-h-0 flex flex-col">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 shrink-0">
              Versions ({iterations.length})
            </h3>
            <ScrollArea className="flex-1 max-h-60 lg:max-h-none">
              <div className="space-y-1.5 pr-2">
                {iterations.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No versions yet</p>
                ) : (
                  iterations.map((iter, idx) => (
                    <button
                      key={idx}
                      onClick={() => setSelectedIteration(idx)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                        currentIdx === idx
                          ? "bg-primary/10 text-primary font-medium"
                          : "hover:bg-muted text-foreground"
                      }`}
                      data-testid={`button-iteration-${idx}`}
                    >
                      <div className="flex items-center justify-between">
                        <span>Version {idx + 1}</span>
                        {currentIdx === idx && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                            Active
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 text-muted-foreground">
                        <Clock className="h-2.5 w-2.5" />
                        <span className="text-[10px]">
                          {new Date(iter.createdAt).toLocaleString()}
                        </span>
                      </div>
                      {iter.refinementPrompt && (
                        <p className="text-[10px] text-muted-foreground mt-0.5 line-clamp-2 break-words">
                          {iter.refinementPrompt}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* Center Panel — Upload / Generate / Visual Preview + Refine */}
        <div className="flex-1 flex flex-col p-6 overflow-auto">
          {!hasDocument && !uploadDoc.isPending && (
            <div
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors mb-6 ${
                dragOver ? "border-primary bg-primary/5" : "border-border"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              data-testid="area-upload"
            >
              <Upload className="h-10 w-10 text-muted-foreground/40 mx-auto mb-4" />
              <h3 className="text-sm font-medium text-foreground mb-1">
                Upload your manuscript
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Drag and drop a PDF, DOCX, or TXT file (max 15 MB), or click to browse
              </p>
              <label>
                <input
                  type="file"
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file);
                    e.target.value = "";
                  }}
                  disabled={isBusy}
                  data-testid="input-file-upload"
                />
                <Button variant="outline" size="sm" asChild disabled={isBusy}>
                  <span className="cursor-pointer">Choose File</span>
                </Button>
              </label>
            </div>
          )}

          {hasDocument && !currentImage && !isBusy && (
            <div className="flex flex-col items-center justify-center flex-1 py-12">
              <Sparkles className="h-12 w-12 text-muted-foreground/30 mb-4" />
              <h3 className="text-sm font-medium text-foreground mb-1">Ready to generate</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Your manuscript has been analyzed internally. Generate a 1200×1200 graphical abstract.
              </p>
              <Button
                onClick={() => generateAbstract.mutate()}
                disabled={isBusy}
                data-testid="button-generate"
              >
                <Sparkles className="h-4 w-4 mr-1.5" />
                Generate Graphical Abstract
              </Button>
            </div>
          )}

          {isBusy && (
            <div className="flex flex-col items-center justify-center flex-1 py-12">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <h3 className="text-sm font-medium text-foreground mb-1">
                {uploadDoc.isPending
                  ? "Processing manuscript..."
                  : refineAbstract.isPending
                    ? "Refining graphical abstract..."
                    : "Generating graphical abstract..."}
              </h3>
              <p className="text-xs text-muted-foreground mb-4">
                Synthesizing 1200×1200 vector layout...
              </p>
              <Progress value={68} className="w-64" />
            </div>
          )}

          {currentImage && !isBusy && (
            <div className="flex flex-col items-center gap-6">
              <Card
                className="overflow-hidden border border-border p-2 bg-white shadow-xs"
                data-testid="card-abstract-preview"
              >
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(currentImage.svgMarkup)}`}
                  alt={`Graphical Abstract Version ${(currentIdx ?? 0) + 1}`}
                  className="max-w-full h-auto rounded"
                  style={{ maxHeight: "62vh" }}
                  data-testid="img-abstract"
                />
              </Card>

              {currentImage.styleNotes && (
                <p className="text-xs text-muted-foreground text-center">
                  {currentImage.styleNotes}
                </p>
              )}

              <div className="w-full max-w-2xl space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  {hasDocument && (
                    <Button
                      onClick={() => generateAbstract.mutate()}
                      disabled={isBusy}
                      variant="outline"
                      size="sm"
                      data-testid="button-regenerate"
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1.5" />
                      Regenerate
                    </Button>
                  )}
                  {REFINE_PRESETS.map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="text-xs h-7 px-2.5"
                      onClick={() => setRefinePrompt(preset)}
                    >
                      {preset}
                    </Button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Textarea
                    placeholder="Describe your refinement (e.g. 'simplify layout', 'dark slate theme', 'high contrast palette', 'larger labels')..."
                    value={refinePrompt}
                    onChange={(e) => setRefinePrompt(e.target.value)}
                    rows={2}
                    className="text-sm"
                    data-testid="input-refine-prompt"
                  />
                  <Button
                    onClick={() => {
                      if (refinePrompt.trim()) {
                        refineAbstract.mutate(refinePrompt.trim());
                      }
                    }}
                    disabled={isBusy || !refinePrompt.trim()}
                    className="shrink-0"
                    data-testid="button-refine"
                  >
                    <Wand2 className="h-4 w-4 mr-1.5" />
                    Refine
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel — Export & Specifications */}
        <div className="w-full lg:w-60 border-t lg:border-t-0 lg:border-l border-border bg-card p-4 flex flex-col gap-4 shrink-0">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Export
          </h3>

          {currentImage ? (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3">
                Version {(currentIdx ?? 0) + 1} — 1200 × 1200 px
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={handleDownloadSvg}
                data-testid="button-download-svg"
              >
                <Download className="h-3.5 w-3.5" />
                Download SVG
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={handleDownloadPng}
                disabled={isExportingPng}
                data-testid="button-download-png"
              >
                {isExportingPng ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download PNG
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">
              Generate an abstract to enable exports
            </p>
          )}

          <Separator />

          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Specifications
            </h3>
            <div className="space-y-1.5 text-xs text-muted-foreground">
              <p>Dimensions: 1200 × 1200 px</p>
              <p>SVG: Native vector</p>
              <p>PNG: Client Canvas render</p>
              <p>Max upload: 15 MB</p>
              <p>Color-blind safe palette</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
