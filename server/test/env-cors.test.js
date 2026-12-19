"use strict";

const { app, request, ensureSchema, closeTestDatabase } = require("./helpers");
const { loadEnv } = require("../validators/env");

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

test("/health mengembalikan 200 dengan envelope data status ok", async () => {
    const response = await request(app).get("/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: { status: "ok" } });
});

test("CORS mengizinkan origin terdaftar dan menolak origin lain", async () => {
    const allowed = await request(app)
        .get("/health")
        .set("Origin", "http://allowed.test");
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe(
        "http://allowed.test",
    );

    const denied = await request(app)
        .get("/health")
        .set("Origin", "http://evil.test");
    expect(denied.status).toBe(200);
    expect(denied.headers["access-control-allow-origin"]).toBeUndefined();

    const preflight = await request(app)
        .options("/api/auth/login")
        .set("Origin", "http://second.test")
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "content-type,authorization");
    expect([200, 204]).toContain(preflight.status);
    expect(preflight.headers["access-control-allow-origin"]).toBe(
        "http://second.test",
    );
});

test("env validation gagal cepat untuk secret pendek atau wajib kosong", () => {
    const base = {
        NODE_ENV: "test",
        PORT: "3000",
        DATABASE_URL:
            "postgres://postgres:postgres@127.0.0.1:5432/kalamora_test",
        CORS_ORIGIN: "http://localhost:5173",
        JWT_SECRET: "x".repeat(40),
        IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
        IMAGEKIT_PUBLIC_KEY: "pub",
        IMAGEKIT_PRIVATE_KEY: "priv",
    };
    expect(() => loadEnv({ ...base, JWT_SECRET: "" })).toThrow(/JWT_SECRET/);
    expect(() => loadEnv({ ...base, JWT_SECRET: "short" })).toThrow(
        /JWT_SECRET/,
    );
    expect(() => loadEnv({ ...base, DATABASE_URL: "" })).toThrow(
        /DATABASE_URL/,
    );
    expect(() => loadEnv({ ...base, CORS_ORIGIN: "" })).toThrow(/CORS_ORIGIN/);
    expect(() => loadEnv({ ...base, IMAGEKIT_PRIVATE_KEY: "" })).toThrow(
        /IMAGEKIT_PRIVATE_KEY/,
    );
    expect(() =>
        loadEnv({ ...base, NODE_ENV: "production", CORS_ORIGIN: "*" }),
    ).toThrow(/wildcard/i);
    const env = loadEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.JWT_EXPIRES_IN).toBe("7d");
    expect(env.IMAGEKIT_TEMPLATE_FOLDER).toBe("/kalamora/templates");
    expect(env.IMAGEKIT_PHOTO_FOLDER).toBe("/kalamora/photos");
    expect(env.corsOrigins).toEqual(["http://localhost:5173"]);
});
