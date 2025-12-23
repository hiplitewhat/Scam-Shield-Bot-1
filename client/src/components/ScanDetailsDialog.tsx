import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Scan } from "@shared/schema";
import { ShieldAlert, ShieldCheck, Terminal, Bot, Image as ImageIcon, Calendar } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface ScanDetailsDialogProps {
  scan: Scan | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ScanDetailsDialog({ scan, open, onOpenChange }: ScanDetailsDialogProps) {
  if (!scan) return null;

  const isScam = scan.isScam;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl border-white/10 bg-[#0f1115] text-foreground sm:max-h-[90vh]">
        <DialogHeader>
          <div className="flex items-center justify-between pr-8">
            <DialogTitle className="font-display text-2xl font-bold">
              Scan Analysis Report #{scan.id}
            </DialogTitle>
            <Badge variant={isScam ? "destructive" : "outline"} className={cn(
              "px-3 py-1 text-sm font-semibold uppercase tracking-wide",
              !isScam && "border-green-500/30 text-green-400 bg-green-500/10"
            )}>
              {isScam ? (
                <span className="flex items-center gap-1.5"><ShieldAlert className="h-4 w-4" /> THREAT DETECTED</span>
              ) : (
                <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4" /> SAFE CONTENT</span>
              )}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              {scan.createdAt ? format(new Date(scan.createdAt), "PPP p") : "Unknown date"}
            </span>
            {scan.confidence && (
              <span className="flex items-center gap-1.5">
                <Bot className="h-3.5 w-3.5" />
                Confidence Score: <span className="text-foreground font-medium">{scan.confidence}%</span>
              </span>
            )}
          </div>
        </DialogHeader>

        <div className="grid gap-6 py-4 md:grid-cols-2">
          {/* Left Column: Image */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <ImageIcon className="h-4 w-4" />
              Analyzed Image
            </div>
            <div className="overflow-hidden rounded-xl border border-white/10 bg-black/50 shadow-inner">
              <a href={scan.imageUrl} target="_blank" rel="noopener noreferrer" className="block cursor-zoom-in">
                <img 
                  src={scan.imageUrl} 
                  alt="Scanned content" 
                  className="h-auto w-full object-contain"
                />
              </a>
            </div>
            <p className="text-xs text-muted-foreground text-center italic">
              Click image to open original in new tab
            </p>
          </div>

          {/* Right Column: Analysis Data */}
          <div className="flex flex-col gap-6">
            {/* AI Analysis */}
            <div className="flex-1 space-y-3 rounded-xl border border-white/5 bg-white/5 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-primary">
                <Bot className="h-4 w-4" />
                AI Analysis Result
              </div>
              <ScrollArea className="h-[120px] w-full pr-4">
                <p className="text-sm leading-relaxed text-foreground/90 font-medium">
                  {scan.analysisResult || "No specific analysis details available."}
                </p>
              </ScrollArea>
            </div>

            {/* Extracted Text (OCR) */}
            <div className="flex-1 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <Terminal className="h-4 w-4" />
                OCR Extracted Text
              </div>
              <div className="relative rounded-xl border border-white/10 bg-black/80 font-mono text-xs">
                <ScrollArea className="h-[200px] w-full p-4">
                  {scan.extractedText ? (
                    <pre className="whitespace-pre-wrap text-green-400/90 selection:bg-green-900/50">
                      {scan.extractedText}
                    </pre>
                  ) : (
                    <span className="italic text-muted-foreground">No text could be extracted from this image.</span>
                  )}
                </ScrollArea>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
