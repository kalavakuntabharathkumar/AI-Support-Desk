import request from "supertest";
import { app } from "../src/app";

describe("HTTP basics", () => {
  test("health endpoint is available", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
  });

  test("create route validates its body before database access", async () => {
    const response = await request(app).post("/tickets").send({ subject: "x" });
    expect(response.status).toBe(400);
  });

  test("search route rejects a missing query", async () => {
    const response = await request(app).get("/tickets/search");
    expect(response.status).toBe(400);
  });

  test("id routes reject non-numeric ids", async () => {
    const response = await request(app).get("/tickets/nope");
    expect(response.status).toBe(400);
  });

  test("patch route rejects invalid ids", async () => {
    const response = await request(app).patch("/tickets/0").send({ status: "open" });
    expect(response.status).toBe(400);
  });

  test("delete route rejects invalid ids", async () => {
    const response = await request(app).delete("/tickets/abc");
    expect(response.status).toBe(400);
  });
});
