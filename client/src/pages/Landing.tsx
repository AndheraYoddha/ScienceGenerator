import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";
import { FlaskConical, Upload, Sparkles, Share2, Download, ArrowRight } from "lucide-react";

export default function Landing() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-2xl text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-2">
            <FlaskConical className="h-8 w-8 text-primary" />
          </div>
          <h1
            className="text-3xl font-bold tracking-tight text-foreground"
            data-testid="text-hero-title"
          >
            Scientific Graphical Abstracts, Powered by AI
          </h1>
          <p
            className="text-muted-foreground text-base leading-relaxed max-w-lg mx-auto"
            data-testid="text-hero-description"
          >
            Upload your manuscript, generate journal-ready 1200×1200 graphical abstracts,
            refine iteratively, and export crisp SVG or PNG figures — zero setup required.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Button
              size="lg"
              onClick={() => setLocation("/workspace")}
              data-testid="button-get-started"
            >
              Continue Anonymously
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            No sign-up required • Includes 4 pre-run scientific graphical abstracts ready to inspect, refine, and export.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-4xl mt-20 px-4">
          {[
            {
              icon: Upload,
              title: "Upload Manuscript",
              desc: "PDF, DOCX, or TXT up to 15 MB",
            },
            {
              icon: Sparkles,
              title: "AI Generation",
              desc: "Automatic 1200×1200 graphical abstract",
            },
            {
              icon: Share2,
              title: "Iterate & Refine",
              desc: "Version history with prompt refinements",
            },
            {
              icon: Download,
              title: "Export",
              desc: "Download crisp SVG vector or PNG",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="text-center p-5 rounded-xl border border-border bg-card"
            >
              <item.icon className="h-6 w-6 text-primary mx-auto mb-3" />
              <h3 className="text-sm font-semibold text-foreground mb-1">{item.title}</h3>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
