import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { startBot, scanOldMessages } from "./bot";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Start the Discord Bot
  try {
    startBot();
    console.log("Discord bot started");
  } catch (error) {
    console.error("Failed to start Discord bot:", error);
  }

  app.get(api.scans.list.path, async (req, res) => {
    const scans = await storage.getScans();
    res.json(scans);
  });

  app.get(api.scans.get.path, async (req, res) => {
    const scan = await storage.getScan(Number(req.params.id));
    if (!scan) {
      return res.status(404).json({ message: 'Scan not found' });
    }
    res.json(scan);
  });

  app.delete(api.scans.delete.path, async (req, res) => {
    const scan = await storage.getScan(Number(req.params.id));
    if (!scan) {
      return res.status(404).json({ message: 'Scan not found' });
    }
    await storage.deleteScan(Number(req.params.id));
    res.status(204).send();
  });

  app.delete(api.scans.deleteOld.path, async (req, res) => {
    const daysOld = Number(req.params.daysOld);
    if (isNaN(daysOld) || daysOld < 0) {
      return res.status(400).json({ message: 'Invalid daysOld parameter' });
    }
    const deleted = await storage.deleteOldScans(daysOld);
    res.json({ deleted });
  });

  app.post('/api/scan-old-messages', async (req, res) => {
    try {
      const { channelId, daysOld = 7 } = req.body;
      if (!channelId) {
        return res.status(400).json({ message: 'channelId is required' });
      }
      const scanned = await scanOldMessages(channelId, daysOld);
      res.json({ scanned });
    } catch (error) {
      console.error("Error scanning old messages:", error);
      res.status(500).json({ message: error instanceof Error ? error.message : 'Failed to scan messages' });
    }
  });

  app.get("/api/config/:guildId", async (req, res) => {
    const config = await storage.getGuildConfig(req.params.guildId);
    res.json(config || { guildId: req.params.guildId, logChannelId: null });
  });

  app.post("/api/config", async (req, res) => {
    const config = await storage.setGuildConfig(req.body);
    res.json(config);
  });

  return httpServer;
}
