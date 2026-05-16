import { describe, test, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockCookieStore = {
  get: vi.fn(),
  set: vi.fn(),
  delete: vi.fn(),
};

vi.mock("next/headers", () => ({
  cookies: vi.fn(() => Promise.resolve(mockCookieStore)),
}));

const { createSession, getSession, deleteSession, verifySession } = await import("@/lib/auth");

async function validToken(userId = "user-1", email = "test@example.com") {
  vi.clearAllMocks();
  await createSession(userId, email);
  const token = mockCookieStore.set.mock.calls[0][1];
  vi.clearAllMocks();
  return token;
}

describe("createSession", () => {
  beforeEach(() => vi.clearAllMocks());

  test("sets an httpOnly cookie", async () => {
    await createSession("user-1", "test@example.com");

    expect(mockCookieStore.set).toHaveBeenCalledOnce();
    const [name, , options] = mockCookieStore.set.mock.calls[0];
    expect(name).toBe("auth-token");
    expect(options).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
  });

  test("sets a cookie with a signed JWT", async () => {
    await createSession("user-1", "test@example.com");

    const token: string = mockCookieStore.set.mock.calls[0][1];
    expect(token.split(".")).toHaveLength(3);
  });

  test("cookie expires in 7 days", async () => {
    const before = Date.now();
    await createSession("user-1", "test@example.com");
    const after = Date.now();

    const { expires } = mockCookieStore.set.mock.calls[0][2];
    const expiresMs = new Date(expires).getTime();
    const sevenDays = 7 * 24 * 60 * 60 * 1000;

    expect(expiresMs).toBeGreaterThanOrEqual(before + sevenDays - 1000);
    expect(expiresMs).toBeLessThanOrEqual(after + sevenDays + 1000);
  });
});

describe("getSession", () => {
  test("returns null when cookie is absent", async () => {
    mockCookieStore.get.mockReturnValue(undefined);
    expect(await getSession()).toBeNull();
  });

  test("returns null for a tampered token", async () => {
    mockCookieStore.get.mockReturnValue({ value: "bad.token.value" });
    expect(await getSession()).toBeNull();
  });

  test("returns session payload for a valid token", async () => {
    const token = await validToken("user-1", "test@example.com");
    mockCookieStore.get.mockReturnValue({ value: token });

    const session = await getSession();
    expect(session?.userId).toBe("user-1");
    expect(session?.email).toBe("test@example.com");
    expect(session?.expiresAt).toBeDefined();
  });
});

describe("deleteSession", () => {
  test("deletes the auth-token cookie", async () => {
    vi.clearAllMocks();
    await deleteSession();
    expect(mockCookieStore.delete).toHaveBeenCalledWith("auth-token");
  });
});

describe("verifySession", () => {
  function makeRequest(token?: string): NextRequest {
    return {
      cookies: { get: vi.fn().mockReturnValue(token ? { value: token } : undefined) },
    } as unknown as NextRequest;
  }

  test("returns null when cookie is absent in request", async () => {
    expect(await verifySession(makeRequest())).toBeNull();
  });

  test("returns null for a tampered token in request", async () => {
    expect(await verifySession(makeRequest("bad.token.value"))).toBeNull();
  });

  test("returns session payload for a valid token in request", async () => {
    const token = await validToken("user-2", "other@example.com");

    const session = await verifySession(makeRequest(token));
    expect(session?.userId).toBe("user-2");
    expect(session?.email).toBe("other@example.com");
  });
});
