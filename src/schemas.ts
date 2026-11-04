import { z } from "zod";

// Keep request validation close to the route layer.\nexport const createTicketSchema = z.object({
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(10000),
  customerEmail: z.string().email()
});

export const updateTicketSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved"]).optional(),
  category: z.string().trim().min(2).max(80).optional()
}).refine((value) => Object.keys(value).length > 0);

export const searchSchema = z.object({
  q: z.string().trim().min(1).max(200)
});
