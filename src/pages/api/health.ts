import type { NextApiRequest, NextApiResponse } from "next";
import { initializeDatabase } from "@/src/lib/db";
import { AppDataSource } from "@/src/data-source";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Initialize database connection if not already initialized
    await initializeDatabase();
    
    // Check if database is initialized
    const isDatabaseConnected = AppDataSource.isInitialized;
    
    // Test database connection
    let dbTest = false;
    if (isDatabaseConnected) {
      try {
        await AppDataSource.query("SELECT 1");
        dbTest = true;
      } catch (error) {
        console.error("Database test query failed:", error);
      }
    }
    
    return res.status(200).json({
      status: "ok",
      database: isDatabaseConnected && dbTest ? "connected" : "disconnected",
      synchronize: AppDataSource.options.synchronize,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error("Health check error:", error);
    return res.status(503).json({
      status: "error",
      error: "Service unavailable",
      message: error.message,
      timestamp: new Date().toISOString(),
    });
  }
}

