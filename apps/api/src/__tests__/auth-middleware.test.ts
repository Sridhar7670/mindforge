import assert from "node:assert/strict";
import { before, describe, it } from "node:test";
import type { Request, Response } from "express";

type AuthModule = typeof import("../middleware/auth");
let authMod: AuthModule;

function createMockRes() {
  const state: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };
  const res = {
    status(code: number) {
      state.statusCode = code;
      return res;
    },
    json(payload: unknown) {
      state.body = payload;
      return res;
    },
  } as unknown as Response;

  return { res, state };
}

describe("auth middleware", () => {
  before(async () => {
    process.env.NODE_ENV = "test";
    process.env.DATABASE_URL = "postgresql://mindforge:mindforge@localhost:5432/mindforge";
    process.env.JWT_SECRET = "test_jwt_secret_that_is_at_least_32_characters";
    process.env.WEB_ORIGIN = "http://localhost:3000";
    authMod = await import("../middleware/auth");
  });

  it("requireAuth authenticates a valid signed cookie", () => {
    const token = authMod.signAuthToken({
      sub: "user-123",
      email: "user@example.com",
    });
    const req = {
      cookies: { [authMod.AUTH_COOKIE_NAME]: token },
    } as unknown as Parameters<AuthModule["requireAuth"]>[0];
    const { res, state } = createMockRes();
    let nextCalled = false;

    authMod.requireAuth(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.deepEqual(req.user, { sub: "user-123", email: "user@example.com" });
    assert.equal(state.statusCode, 200);
  });

  it("requireAuth rejects missing or invalid tokens with 401", () => {
    const reqMissing = { cookies: {} } as unknown as Parameters<
      AuthModule["requireAuth"]
    >[0];
    const missingMock = createMockRes();
    authMod.requireAuth(reqMissing, missingMock.res, () => {
      assert.fail("next should not be called");
    });
    assert.equal(missingMock.state.statusCode, 401);

    const reqInvalid = {
      cookies: { [authMod.AUTH_COOKIE_NAME]: "not-a-jwt" },
    } as unknown as Parameters<AuthModule["requireAuth"]>[0];
    const invalidMock = createMockRes();
    authMod.requireAuth(reqInvalid, invalidMock.res, () => {
      assert.fail("next should not be called");
    });
    assert.equal(invalidMock.state.statusCode, 401);
  });

  it("csrfOriginCheck allows GET and matching Origin/Referer, blocks mismatches", () => {
    const getReq = { method: "GET", headers: {} } as unknown as Request;
    const getRes = createMockRes();
    let nextGet = false;
    authMod.csrfOriginCheck(getReq, getRes.res, () => {
      nextGet = true;
    });
    assert.equal(nextGet, true);

    const goodOriginReq = {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    } as unknown as Request;
    const goodOriginRes = createMockRes();
    let nextGoodOrigin = false;
    authMod.csrfOriginCheck(goodOriginReq, goodOriginRes.res, () => {
      nextGoodOrigin = true;
    });
    assert.equal(nextGoodOrigin, true);

    const badOriginReq = {
      method: "POST",
      headers: { origin: "https://evil.example.com" },
    } as unknown as Request;
    const badOriginRes = createMockRes();
    authMod.csrfOriginCheck(badOriginReq, badOriginRes.res, () => {
      assert.fail("next should not be called");
    });
    assert.equal(badOriginRes.state.statusCode, 403);

    const badRefererReq = {
      method: "POST",
      headers: { referer: "https://evil.example.com/page" },
    } as unknown as Request;
    const badRefererRes = createMockRes();
    authMod.csrfOriginCheck(badRefererReq, badRefererRes.res, () => {
      assert.fail("next should not be called");
    });
    assert.equal(badRefererRes.state.statusCode, 403);
  });
});
