import express, { Request, Response } from "express";
import swaggerUi from "swagger-ui-express";
import { pool } from "./db";
import { createTicketSchema, searchSchema, updateTicketSchema } from "./schemas";
import { triageTicket } from "./ai";

export const app = express();
app.use(express.json());

const docs = {
  openapi: "3.0.0",
  info: { title: "Support Desk API", version: "1.0.0" },
  paths: {
    "/tickets": {
      get: { summary: "List tickets" },
      post: { summary: "Create a ticket" }
    },
    "/tickets/search": { get: { summary: "Search tickets using full-text search" } },
    "/tickets/{id}": {
      get: { summary: "Get one ticket" },
      patch: { summary: "Update ticket status or category" },
      delete: { summary: "Delete a ticket" }
    },
    "/tickets/{id}/triage": { post: { summary: "Suggest a category and reply using OpenAI" } }
  }
};
app.use("/docs", swaggerUi.serve, swaggerUi.setup(docs));

function validId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.post("/tickets", async (req: Request, res: Response) => {
  const parsed = createTicketSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const { subject, description, customerEmail } = parsed.data;
    const result = await pool.query(
      "INSERT INTO tickets(subject, description, customer_email) VALUES($1, $2, $3) RETURNING *",
      [subject, description, customerEmail]
    );
    return res.status(201).json(result.rows[0]);
  } catch {
    return res.status(500).json({ error: "Could not create ticket" });
  }
});

app.get("/tickets", async (_req, res) => {
  try {
    const result = await pool.query("SELECT * FROM tickets ORDER BY created_at DESC LIMIT 100");
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: "Could not list tickets" });
  }
});

app.get("/tickets/search", async (req, res) => {
  const parsed = searchSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const result = await pool.query(
      `SELECT * FROM tickets
       WHERE to_tsvector('english', subject || ' ' || description)
       @@ plainto_tsquery('english', $1)
       ORDER BY ts_rank(to_tsvector('english', subject || ' ' || description),
                        plainto_tsquery('english', $1)) DESC
       LIMIT 50`,
      [parsed.data.q]
    );
    res.json(result.rows);
  } catch {
    res.status(500).json({ error: "Search failed" });
  }
});

app.get("/tickets/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid ticket id" });
  try {
    const result = await pool.query("SELECT * FROM tickets WHERE id = $1", [id]);
    if (!result.rowCount) return res.status(404).json({ error: "Ticket not found" });
    res.json(result.rows[0]);
  } catch {
    res.status(500).json({ error: "Could not get ticket" });
  }
});

app.patch("/tickets/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid ticket id" });
  const parsed = updateTicketSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  try {
    const { status, category } = parsed.data;
    const result = await pool.query(
      `UPDATE tickets SET
       status = COALESCE($2, status),
       category = COALESCE($3, category),
       updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [id, status ?? null, category ?? null]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Ticket not found" });
    res.json(result.rows[0]);
  } catch {
    res.status(500).json({ error: "Could not update ticket" });
  }
});

app.delete("/tickets/:id", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid ticket id" });
  try {
    const result = await pool.query("DELETE FROM tickets WHERE id = $1 RETURNING id", [id]);
    if (!result.rowCount) return res.status(404).json({ error: "Ticket not found" });
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Could not delete ticket" });
  }
});

app.post("/tickets/:id/triage", async (req, res) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ error: "Invalid ticket id" });
  try {
    const found = await pool.query("SELECT * FROM tickets WHERE id = $1", [id]);
    if (!found.rowCount) return res.status(404).json({ error: "Ticket not found" });
    const ticket = found.rows[0];
    const suggestion = await triageTicket(ticket.subject, ticket.description);
    const updated = await pool.query(
      "UPDATE tickets SET category = $2, ai_reply = $3, updated_at = NOW() WHERE id = $1 RETURNING *",
      [id, suggestion.category, suggestion.reply]
    );
    res.json(updated.rows[0]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Triage failed";
    res.status(502).json({ error: message });
  }
});
