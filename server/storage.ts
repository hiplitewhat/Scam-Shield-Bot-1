import { db } from "./db";
import { scans, type InsertScan, type Scan } from "@shared/schema";
import { eq, desc, lt } from "drizzle-orm";

export interface IStorage {
  createScan(scan: InsertScan): Promise<Scan>;
  getScans(): Promise<Scan[]>;
  getScan(id: number): Promise<Scan | undefined>;
  deleteScan(id: number): Promise<void>;
  deleteOldScans(daysOld: number): Promise<number>;
  getOldScams(daysOld: number): Promise<Scan[]>;
}

export class DatabaseStorage implements IStorage {
  async createScan(scan: InsertScan): Promise<Scan> {
    const [newScan] = await db.insert(scans).values(scan).returning();
    return newScan;
  }

  async getScans(): Promise<Scan[]> {
    return await db.select().from(scans).orderBy(desc(scans.createdAt));
  }

  async getScan(id: number): Promise<Scan | undefined> {
    const [scan] = await db.select().from(scans).where(eq(scans.id, id));
    return scan;
  }

  async deleteScan(id: number): Promise<void> {
    await db.delete(scans).where(eq(scans.id, id));
  }

  async deleteOldScans(daysOld: number): Promise<number> {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    const result = await db.delete(scans).where(lt(scans.createdAt, cutoffDate));
    return result.rowCount || 0;
  }

  async getOldScams(daysOld: number): Promise<Scan[]> {
    const cutoffDate = new Date(Date.now() - daysOld * 24 * 60 * 60 * 1000);
    return await db.select().from(scans).where(lt(scans.createdAt, cutoffDate));
  }
}

export const storage = new DatabaseStorage();
