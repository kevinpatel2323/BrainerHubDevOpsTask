import type { NextApiRequest, NextApiResponse } from "next";
import { initializeDatabase } from "@/src/lib/db";
import { AppDataSource } from "@/src/data-source";
import { User } from "@/src/entity/User";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  await initializeDatabase();
  const userRepository = AppDataSource.getRepository(User);

  if (req.method === "GET") {
    try {
      const users = await userRepository.find();
      return res.status(200).json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      return res.status(500).json({ error: "Failed to fetch users" });
    }
  }

  if (req.method === "POST") {
    try {
      const { firstName, lastName, email } = req.body;

      if (!firstName || !lastName || !email) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const user = userRepository.create({ firstName, lastName, email });
      const savedUser = await userRepository.save(user);

      return res.status(201).json(savedUser);
    } catch (error) {
      console.error("Error creating user:", error);
      return res.status(500).json({ error: "Failed to create user" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}

