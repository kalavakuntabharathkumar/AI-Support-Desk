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


test("trims whitespace from ticket subject", () => {
  const result = createTicketSchema.safeParse({
    subject: "  Login issue  ",
    description: "The user cannot access their account.",
    customerEmail: "person@example.com"
  });
  expect(result.success).toBe(true);
  if (result.success) expect(result.data.subject).toBe("Login issue");
});


test.each([
  ["a@example.com"], ["person+tag@example.org"], ["first.last@example.co"],
  ["name_1@example.net"], ["support-team@example.io"], ["x@y.dev"],
  ["hello123@example.com"], ["billing@example.org"], ["qa@example.test"]
])("accepts email address %s", (email) => {
  expect(createTicketSchema.safeParse({
    subject: "Payment question",
    description: "I need help understanding this payment.",
    customerEmail: email
  }).success).toBe(true);
});

test.each([
  ["missing-at.example.com"], ["no-domain@"], ["@example.com"],
  ["two@@example.com"], ["spaces in@email.com"], [""],
  ["plain-text"], ["user@.com"], ["user@example"]
])("rejects invalid email address %s", (email) => {
  expect(createTicketSchema.safeParse({
    subject: "Payment question",
    description: "I need help understanding this payment.",
    customerEmail: email
  }).success).toBe(false);
});
