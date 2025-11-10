import { AppDataSource } from "../data-source";

let initialized = false;

export async function initializeDatabase() {
  // Ensure this only runs on the server
  if (typeof window !== "undefined") {
    throw new Error("Database initialization can only run on the server");
  }

  if (initialized && AppDataSource.isInitialized) {
    return AppDataSource;
  }

  if (!AppDataSource.isInitialized) {
    try {
      console.log("Initializing database connection...");
      // Use environment variables for logging to avoid TypeScript type issues
      console.log("Database config:", {
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || "5432",
        database: process.env.DB_NAME || "brainerhub",
        username: process.env.DB_USER || "postgres",
        synchronize: process.env.DB_SYNCHRONIZE === "true" || 
          (process.env.NODE_ENV !== "production" && process.env.DB_SYNCHRONIZE !== "false"),
      });
      
      await AppDataSource.initialize();
      initialized = true;
      console.log("Database connected successfully");
      // Access synchronize from options using type assertion for logging only
      const syncMode = (AppDataSource.options as any).synchronize;
      console.log("Synchronize mode:", syncMode);
    } catch (error) {
      console.error("Failed to initialize database:", error);
      throw error;
    }
  }

  return AppDataSource;
}

export async function closeDatabase() {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
    initialized = false;
    console.log("Database connection closed");
  }
}

