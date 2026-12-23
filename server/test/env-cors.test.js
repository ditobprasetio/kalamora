"use strict";

const {
    TEST_ENV,
    app,
    db,
    fakeImageKit,
    request,
    ensureSchema,
    closeTestDatabase,
} = require("./helpers");
const { createApp } = require("../app");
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

test("header keamanan dan Cache-Control no-store ada di respons API dan error", async () => {
    const responses = [
        await request(app).get("/api/templates"),
        await request(app)
            .post("/api/auth/login")
            .send({ username: "x", password: "wrong" }),
        await request(app)
            .options("/api/auth/login")
            .set("Origin", "http://allowed.test")
            .set("Access-Control-Request-Method", "POST"),
    ];
    for (const response of responses) {
        expect(response.headers["x-content-type-options"]).toBe("nosniff");
        expect(response.headers["x-frame-options"]).toBe("DENY");
        expect(response.headers["referrer-policy"]).toBe("no-referrer");
        expect(response.headers["permissions-policy"]).toBe(
            "camera=(self), microphone=(), geolocation=()",
        );
        expect(response.headers["content-security-policy"]).toBe(
            "default-src 'none'; frame-ancestors 'none'",
        );
        expect(response.headers["cache-control"]).toBe("no-store");
        expect(response.headers["x-powered-by"]).toBeUndefined();
    }

    const health = await request(app).get("/health");
    expect(health.headers["x-content-type-options"]).toBe("nosniff");
    expect(health.headers["x-frame-options"]).toBe("DENY");
    expect(health.headers["referrer-policy"]).toBe("no-referrer");
    expect(health.headers["strict-transport-security"]).toBeUndefined();
    expect(health.headers["cache-control"]).toBeUndefined();
});

test("HSTS hanya dikirim saat NODE_ENV=production", async () => {
    const prodApp = createApp({
        db,
        env: { ...TEST_ENV, NODE_ENV: "production" },
        imagekit: fakeImageKit,
        worker: {
            maybeTriggerLazy() {},
            kickJobs() {
                return Promise.resolve();
            },
        },
        logger: { error() {} },
    });
    const prodResponse = await request(prodApp).get("/api/templates");
    expect(prodResponse.headers["strict-transport-security"]).toBe(
        "max-age=31536000; includeSubDomains",
    );
    expect(prodResponse.headers["cache-control"]).toBe("no-store");

    const devResponse = await request(app).get("/api/templates");
    expect(devResponse.headers["strict-transport-security"]).toBeUndefined();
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

test("CORS production hanya menerima origin https non-localhost", () => {
    const base = {
        NODE_ENV: "production",
        PORT: "3000",
        DATABASE_URL:
            "postgres://postgres:postgres@127.0.0.1:5432/kalamora_test",
        CORS_ORIGIN: "https://app.example.com",
        JWT_SECRET: "x".repeat(40),
        IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
        IMAGEKIT_PUBLIC_KEY: "pub",
        IMAGEKIT_PRIVATE_KEY: "priv",
    };
    for (const origin of [
        "http://app.example.com",
        "https://localhost:5173",
        "https://localhost.",
        "https://foo.localhost",
        "https://foo.bar.localhost.",
        "https://127.0.0.1:5173",
        "https://127.1",
        "https://127.255.255.254",
        "https://2130706433",
        "https://0.0.0.0",
        "https://[::1]:5173",
        "https://[::ffff:127.0.0.1]",
        "https://[::ffff:7f00:1]",
        "https://[::ffff:0.0.0.0]",
    ]) {
        expect(() => loadEnv({ ...base, CORS_ORIGIN: origin })).toThrow(
            /CORS_ORIGIN/,
        );
    }
    expect(() =>
        loadEnv({
            ...base,
            CORS_ORIGIN: "https://app.example.com,http://api.example.com",
        }),
    ).toThrow(/CORS_ORIGIN/);

    const env = loadEnv({
        ...base,
        CORS_ORIGIN:
            "https://app.example.com,https://admin.example.com:8443,https://kalamora.vercel.app",
    });
    expect(env.corsOrigins).toEqual([
        "https://app.example.com",
        "https://admin.example.com:8443",
        "https://kalamora.vercel.app",
    ]);

    const devEnv = loadEnv({
        ...base,
        NODE_ENV: "development",
        CORS_ORIGIN: "http://localhost:5173",
    });
    expect(devEnv.corsOrigins).toEqual(["http://localhost:5173"]);
});
