import "reflect-metadata";
import { DataSource } from "typeorm";
import { User } from "./entity/User";

export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432"),
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "postgres",
  database: process.env.DB_NAME || "brainerhub",
  // Synchronize: Enable if explicitly set to "true", or if in development and not explicitly disabled
  // In production, synchronize should be false - use migrations instead
  synchronize: process.env.DB_SYNCHRONIZE === "true" || 
    (process.env.NODE_ENV !== "production" && process.env.DB_SYNCHRONIZE !== "false"),
  logging: process.env.DB_LOGGING === "true" || 
    (process.env.NODE_ENV === "development" && process.env.DB_LOGGING !== "false"),
  entities: [User],
  migrations: ["src/migration/**/*.ts"],
  subscribers: ["src/subscriber/**/*.ts"],
  // Connection pool settings for production
  extra: {
    max: parseInt(process.env.DB_MAX_CONNECTIONS || "10"),
    connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || "5000"),
  },
});

