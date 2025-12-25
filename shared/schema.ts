import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const scans = pgTable("scans", {
  id: serial("id").primaryKey(),
  imageUrl: text("image_url").notNull(),
  extractedText: text("extracted_text"),
  analysisResult: text("analysis_result"),
  isScam: boolean("is_scam").default(false),
  confidence: integer("confidence"),
  channelId: text("channel_id"),
  guildId: text("guild_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const guildConfigs = pgTable("guild_configs", {
  guildId: text("guild_id").primaryKey(),
  logChannelId: text("log_channel_id"),
});

export const insertScanSchema = createInsertSchema(scans).omit({ 
  id: true, 
  createdAt: true 
});

export const insertGuildConfigSchema = createInsertSchema(guildConfigs);

export type Scan = typeof scans.$inferSelect;
export type InsertScan = z.infer<typeof insertScanSchema>;
export type GuildConfig = typeof guildConfigs.$inferSelect;
export type InsertGuildConfig = z.infer<typeof insertGuildConfigSchema>;
