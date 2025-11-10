import type { NextApiRequest, NextApiResponse } from "next";
import { initializeDatabase } from "@/src/lib/db";
import { AppDataSource } from "@/src/data-source";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "POST" && req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    // Initialize database connection
    await initializeDatabase();
    
    // Check if database is initialized
    if (!AppDataSource.isInitialized) {
      return res.status(500).json({ 
        error: "Database initialization failed",
        initialized: false 
      });
    }

    // Test connection by running a simple query
    await AppDataSource.query("SELECT 1");
    
    return res.status(200).json({
      success: true,
      message: "Database initialized successfully",
      initialized: AppDataSource.isInitialized,
      synchronize: AppDataSource.options.synchronize,
    });
  } catch (error: any) {
    console.error("Database initialization error:", error);
    return res.status(500).json({
      error: "Database initialization failed",
      message: error.message,
      initialized: false,
    });
  }
}

