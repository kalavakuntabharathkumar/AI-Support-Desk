import { createTicketSchema, searchSchema, updateTicketSchema } from "../src/schemas";

describe("ticket validation", () => {
  test("accepts a valid ticket", () => {
    expect(createTicketSchema.safeParse({
      subject: "Cannot sign in",
      description: "The sign in page shows an error.",
      customerEmail: "person@example.com"
    }).success).toBe(true);
  });

  test("rejects an invalid email", () => {
    expect(createTicketSchema.safeParse({
      subject: "Cannot sign in",
      description: "The sign in page shows an error.",
      customerEmail: "not-an-email"
    }).success).toBe(false);
  });

  test("rejects an empty update", () => {
    expect(updateTicketSchema.safeParse({}).success).toBe(false);
  });

  test("accepts a known status", () => {
    expect(updateTicketSchema.safeParse({ status: "in_progress" }).success).toBe(true);
  });

  test("rejects an unknown status", () => {
    expect(updateTicketSchema.safeParse({ status: "waiting" }).success).toBe(false);
  });

  test("requires a search term", () => {
    expect(searchSchema.safeParse({ q: "invoice" }).success).toBe(true);
    expect(searchSchema.safeParse({ q: "" }).success).toBe(false);
  });
});
