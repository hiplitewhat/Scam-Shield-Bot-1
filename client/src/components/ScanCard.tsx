import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { ShieldAlert, ShieldCheck, Eye, Terminal } from "lucide-react";
import { Scan } from "@shared/schema";
import { cn } from "@/lib/utils";

interface ScanCardProps {
  scan: Scan;
  onClick: (scan: Scan) => void;
}

export function ScanCard({ scan, onClick }: ScanCardProps) {
  const isScam = scan.isScam;
  const confidence = scan.confidence || 0;
  
  return (
    <motion.div
      layoutId={`card-${scan.id}`}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      onClick={() => onClick(scan)}
      className="group relative cursor-pointer overflow-hidden rounded-xl border border-white/10 bg-card/50 p-4 shadow-lg transition-colors hover:bg-card/80 hover:border-white/20 hover:shadow-xl hover:shadow-black/20"
    >
      <div className="flex gap-4">
        {/* Thumbnail */}
        <div className="relative h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-white/10 bg-black/40">
          {scan.imageUrl ? (
            <img 
              src={scan.imageUrl} 
              alt="Scan thumbnail" 
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <Eye className="h-8 w-8 opacity-50" />
            </div>
          )}
          
          {/* Status Indicator Overlay */}
          <div className={cn(
            "absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-60",
            isScam ? "from-red-900/50" : "from-green-900/50"
          )} />
        </div>

        {/* Content */}
        <div className="flex flex-1 flex-col justify-between py-1">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-foreground">
                Scan #{scan.id}
              </h3>
              <span className="text-xs font-medium text-muted-foreground">
                {scan.createdAt && formatDistanceToNow(new Date(scan.createdAt), { addSuffix: true })}
              </span>
            </div>
            
            <div className="mt-2 flex items-center gap-2">
              <span className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
                isScam 
                  ? "bg-red-500/10 text-red-400 ring-red-500/20" 
                  : "bg-green-500/10 text-green-400 ring-green-500/20"
              )}>
                {isScam ? <ShieldAlert className="h-3 w-3" /> : <ShieldCheck className="h-3 w-3" />}
                {isScam ? "POTENTIAL SCAM" : "LIKELY SAFE"}
              </span>

              {confidence > 0 && (
                <span className="text-xs text-muted-foreground">
                  {confidence}% confidence
                </span>
              )}
            </div>
          </div>
          
          {/* Footer Metadata */}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {scan.extractedText && (
              <div className="flex items-center gap-1">
                <Terminal className="h-3 w-3" />
                <span className="max-w-[150px] truncate">
                  Text detected
                </span>
              </div>
            )}
            {scan.guildId && (
              <div className="ml-auto flex items-center gap-1 opacity-60">
                Server ID: {scan.guildId.slice(0, 8)}...
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
