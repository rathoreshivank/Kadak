import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import app from "../src/app.js";
import {
  connectTestDB,
  clearTestDB,
  closeTestDB,
  createUser,
} from "./testDb.js";

beforeAll(async () => {
  await connectTestDB();
});

beforeEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe("Auth API & App Security", () => {
  it("registers a new user, normalizes email, returns a JWT, and hides password", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Meera Nair",
      email: "  MEERA@Kadak.test ",
      password: "strongpassword",
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: "Meera Nair",
      email: "meera@kadak.test",
      role: "user",
    });
    expect(res.body.user.password).toBeUndefined();
  });

  it("rejects short passwords and duplicate email registrations", async () => {
    const shortPassRes = await request(app).post("/api/auth/register").send({
      name: "Short Pass",
      email: "short@kadak.test",
      password: "123",
    });
    expect(shortPassRes.status).toBe(400);

    await createUser({ email: "taken@kadak.test" });

    const duplicateRes = await request(app).post("/api/auth/register").send({
      name: "Duplicate User",
      email: "taken@kadak.test",
      password: "strongpassword",
    });
    expect(duplicateRes.status).toBe(400);
    expect(duplicateRes.body.message).toBe("Email already registered");
  });

  it("logs in with valid credentials and rejects wrong passwords without leaking internals", async () => {
    await createUser({
      email: "rohan@kadak.test",
      password: "correctpassword",
    });

    const okRes = await request(app).post("/api/auth/login").send({
      email: "rohan@kadak.test",
      password: "correctpassword",
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();
    expect(okRes.body.user.email).toBe("rohan@kadak.test");
    expect(okRes.body.user.password).toBeUndefined();

    const badRes = await request(app).post("/api/auth/login").send({
      email: "rohan@kadak.test",
      password: "wrongpassword",
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.message).toBe("Invalid email or password");
    expect(badRes.body.error).toBeUndefined();
  });

  it("returns current user on GET /api/auth/me and rejects missing, invalid, or expired tokens", async () => {
    const { user, authHeader } = await createUser({ email: "me@kadak.test" });

    const okRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", authHeader);
    expect(okRes.status).toBe(200);
    expect(okRes.body.user.email).toBe("me@kadak.test");

    const missingRes = await request(app).get("/api/auth/me");
    expect(missingRes.status).toBe(401);
    expect(missingRes.body.message).toBe("Not logged in");

    const invalidRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer not-a-real-jwt");
    expect(invalidRes.status).toBe(401);
    expect(invalidRes.body.message).toBe("Not authorized");
    expect(invalidRes.body.error).toBeUndefined();

    const expiredToken = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.message).toBe("Session expired. Please sign in again.");
    expect(expiredRes.body.error).toBeUndefined();
  });

  it("applies Helmet headers, CORS allowlist, and 1mb JSON payload limit", async () => {
    const allowedRes = await request(app)
      .get("/")
      .set("Origin", "http://localhost:5173");
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers["x-content-type-options"]).toBe("nosniff");
    expect(allowedRes.headers["x-powered-by"]).toBeUndefined();
    expect(allowedRes.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173"
    );

    const blockedRes = await request(app)
      .get("/")
      .set("Origin", "https://evil.example");
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.message).toBe("Origin not allowed by CORS");

    const hugePayload = { name: "x".repeat(1_100_000) };
    const largeRes = await request(app)
      .post("/api/auth/login")
      .send(hugePayload);
    expect(largeRes.status).toBe(413);
    expect(largeRes.body.message).toBe("Request body is too large");
  });

  // Keep last because authLimiter counts requests per IP in memory across the test file.
  it("rate-limits excessive login attempts with 429 while leaving GET /api/auth/me unaffected", async () => {
    const { authHeader } = await createUser({ email: "rate@kadak.test" });

    let limitedRes = null;
    for (let i = 0; i < 25; i += 1) {
      const res = await request(app).post("/api/auth/login").send({
        email: "rate@kadak.test",
        password: "wrongpassword",
      });
      if (res.status === 429) {
        limitedRes = res;
        break;
      }
    }

    expect(limitedRes).not.toBeNull();
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.body.message).toMatch(/too many attempts/i);

    // /me should remain reachable for already logged-in sessions
    const meRes = await request(app)
      .get("/api/auth/me")
      .set("Authorization", authHeader);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("rate@kadak.test");
  });
});
