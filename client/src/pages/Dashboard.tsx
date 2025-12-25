import { useState, useEffect } from "react";
import { useScans } from "@/hooks/use-scans";
import { ScanCard } from "@/components/ScanCard";
import { ScanDetailsDialog } from "@/components/ScanDetailsDialog";
import { Shield, Search, Filter, RefreshCcw, Activity, Settings, Bell } from "lucide-react";
import { Scan } from "@shared/schema";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

export default function Dashboard() {
  const { data: scans, isLoading, isError } = useScans();
  const [selectedScan, setSelectedScan] = useState<Scan | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<"all" | "scam" | "safe">("all");
  const [logChannelId, setLogChannelId] = useState("");
  const [isUpdatingConfig, setIsUpdatingConfig] = useState(false);
  const { toast } = useToast();

  // For demo/simplicity we'll use a hardcoded guild ID or first one from scans
  const guildId = scans?.find(s => s.guildId)?.guildId || "default";

  useEffect(() => {
    if (guildId !== "default") {
      fetch(`/api/config/${guildId}`)
        .then(res => res.json())
        .then(data => setLogChannelId(data.logChannelId || ""));
    }
  }, [guildId]);

  const handleUpdateConfig = async () => {
    if (!guildId) return;
    setIsUpdatingConfig(true);
    try {
      await apiRequest("POST", "/api/config", {
        guildId,
        logChannelId
      });
      toast({
        title: "Configuration Updated",
        description: "Log channel ID has been saved successfully.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: "Could not save log channel configuration.",
      });
    } finally {
      setIsUpdatingConfig(false);
    }
  };

  const filteredScans = scans?.filter(scan => {
    const matchesSearch = 
      scan.extractedText?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      scan.id.toString().includes(searchTerm);
    
    const matchesFilter = 
      filter === "all" ? true :
      filter === "scam" ? scan.isScam :
      !scan.isScam;
      
    return matchesSearch && matchesFilter;
  });

  const stats = {
    total: scans?.length || 0,
    scams: scans?.filter(s => s.isScam).length || 0,
    safe: scans?.filter(s => !s.isScam).length || 0,
    scamRate: scans?.length ? Math.round((scans.filter(s => s.isScam).length / scans.length) * 100) : 0
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative h-16 w-16">
            <div className="absolute inset-0 animate-ping rounded-full bg-primary/20"></div>
            <div className="absolute inset-0 flex items-center justify-center rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
            <Shield className="absolute inset-0 m-auto h-6 w-6 text-primary" />
          </div>
          <p className="animate-pulse font-display text-lg text-primary">Loading Sentinel Systems...</p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background text-destructive">
        <div className="text-center">
          <Shield className="mx-auto h-12 w-12 mb-4" />
          <h2 className="text-xl font-bold">System Connection Failed</h2>
          <p className="mt-2 text-muted-foreground">Unable to retrieve scan logs. Please refresh.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background bg-[url('/bg-grid.svg')] bg-fixed selection:bg-primary/30">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        
        {/* Header */}
        <header className="mb-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-gradient-primary font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
                Scam Guard
              </h1>
              <p className="mt-2 text-lg text-muted-foreground font-light">
                Real-time OCR & AI Threat Detection Dashboard
              </p>
            </div>
            
            {/* Stats Overview */}
            <div className="flex items-center gap-4 rounded-2xl border border-white/5 bg-white/5 p-2 backdrop-blur-sm">
              <div className="flex flex-col px-4 py-2 border-r border-white/5">
                <span className="text-xs font-semibold uppercase text-muted-foreground">Scanned</span>
                <span className="font-mono text-xl font-bold text-foreground">{stats.total}</span>
              </div>
              <div className="flex flex-col px-4 py-2 border-r border-white/5">
                <span className="text-xs font-semibold uppercase text-red-400">Threats</span>
                <span className="font-mono text-xl font-bold text-red-400">{stats.scams}</span>
              </div>
              <div className="flex flex-col px-4 py-2">
                <span className="text-xs font-semibold uppercase text-primary">Risk Rate</span>
                <span className="font-mono text-xl font-bold text-primary">{stats.scamRate}%</span>
              </div>
            </div>
          </div>
        </header>

        {/* Filters & Search */}
        <div className="mb-8 flex flex-col gap-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search extracted text or IDs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-card/50 py-2.5 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary backdrop-blur-sm transition-all"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="flex rounded-lg border border-white/10 bg-card/50 p-1 backdrop-blur-sm">
                <button
                  onClick={() => setFilter("all")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    filter === "all" ? "bg-white/10 text-white shadow-sm" : "text-muted-foreground hover:text-white"
                  }`}
                >
                  All
                </button>
                <button
                  onClick={() => setFilter("scam")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    filter === "scam" ? "bg-red-500/20 text-red-400 shadow-sm" : "text-muted-foreground hover:text-red-400"
                  }`}
                >
                  Threats
                </button>
                <button
                  onClick={() => setFilter("safe")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium transition-all ${
                    filter === "safe" ? "bg-green-500/20 text-green-400 shadow-sm" : "text-muted-foreground hover:text-green-400"
                  }`}
                >
                  Safe
                </button>
              </div>
            </div>
          </div>

          {/* Config Panel */}
          <div className="rounded-xl border border-white/10 bg-card/30 p-4 backdrop-blur-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Settings className="h-4 w-4" />
                <span>Alert Configuration</span>
              </div>
              <div className="flex flex-1 items-center gap-2">
                <div className="relative flex-1">
                  <Bell className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Discord Log Channel ID..."
                    value={logChannelId}
                    onChange={(e) => setLogChannelId(e.target.value)}
                    className="pl-10 h-9 bg-background/50 border-white/5"
                    data-testid="input-log-channel"
                  />
                </div>
                <Button 
                  size="sm" 
                  onClick={handleUpdateConfig}
                  disabled={isUpdatingConfig}
                  data-testid="button-save-config"
                >
                  {isUpdatingConfig ? "Saving..." : "Save Log Channel"}
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence>
            {filteredScans?.map((scan) => (
              <ScanCard 
                key={scan.id} 
                scan={scan} 
                onClick={setSelectedScan} 
              />
            ))}
          </AnimatePresence>
          
          {filteredScans?.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center py-20 text-center">
              <div className="mb-4 rounded-full bg-white/5 p-4">
                <Activity className="h-8 w-8 text-muted-foreground opacity-50" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No scans found</h3>
              <p className="text-muted-foreground">Adjust filters or wait for incoming data.</p>
            </div>
          )}
        </div>

        {/* Details Dialog */}
        <ScanDetailsDialog 
          scan={selectedScan} 
          open={!!selectedScan} 
          onOpenChange={(open) => !open && setSelectedScan(null)} 
        />
      </div>
    </div>
  );
}
