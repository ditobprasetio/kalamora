"use strict";

const {
    db,
    app,
    request,
    STRONG_PASSWORD,
    TEST_ENV,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
} = require("./helpers");
const jwtHelper = require("../helpers/jwt");

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
});

test("register memvalidasi password kuat, menormalkan input, dan menolak role dari input", async () => {
    const weakPasswords = [
        "short1!",
        "12345678!",
        "NoNumber!x",
        "NoSpecial1x",
        "        ",
        `Aa1!${"a".repeat(70)}`,
    ];
    for (const password of weakPasswords) {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                username: "weakuser",
                email: "weak@example.com",
                password,
            });
        expect(response.status).toBe(400);
        expect(JSON.stringify(response.body).toLowerCase()).toContain("password");
    }

    const strongExample = await request(app)
        .post("/api/auth/register")
        .send({
            username: "stronguser",
            email: "strong@example.com",
            password: "Rahasia1!",
        });
    expect(strongExample.status).toBe(201);
    expect(strongExample.body.data.user.role).toBe("user");

    const withRole = await request(app)
        .post("/api/auth/register")
        .send({
            username: "roleuser",
            email: "role@example.com",
            password: STRONG_PASSWORD,
            role: "admin",
        });
    expect(withRole.status).toBe(400);

    const register = await request(app)
        .post("/api/auth/register")
        .send({
            username: " UserOne ",
            email: " User@Example.com ",
            password: STRONG_PASSWORD,
        });
    expect(register.status).toBe(201);
    expect(register.body.data.user.username).toBe("userone");
    expect(register.body.data.user.email).toBe("user@example.com");
    expect(register.body.data.user.role).toBe("user");
    expect("password" in register.body.data.user).toBe(false);
    expect("password_hash" in register.body.data.user).toBe(false);
    expect(JSON.stringify(register.body).toLowerCase()).not.toContain(
        "password",
    );
    expect(register.body.data.token).toBeTruthy();

    const duplicateUsername = await request(app)
        .post("/api/auth/register")
        .send({
            username: "userone",
            email: "other@example.com",
            password: STRONG_PASSWORD,
        });
    expect(duplicateUsername.status).toBe(409);
    const duplicateEmail = await request(app)
        .post("/api/auth/register")
        .send({
            username: "otheruser",
            email: "user@example.com",
            password: STRONG_PASSWORD,
        });
    expect(duplicateEmail.status).toBe(409);
});

test("login memakai username, JWT HS256 valid, dan token invalid ditolak", async () => {
    const register = await request(app)
        .post("/api/auth/register")
        .send({
            username: "userone",
            email: "user@example.com",
            password: STRONG_PASSWORD,
        });
    expect(register.status).toBe(201);

    const me = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${register.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.username).toBe("userone");

    const decoded = jwtHelper.decodeToken(register.body.data.token, {
        complete: true,
    });
    expect(decoded.header.alg).toBe("HS256");
    expect(decoded.payload.sub).toBe(String(register.body.data.user.id));
    expect(decoded.payload.role).toBe("user");
    expect(decoded.payload.exp - decoded.payload.iat).toBeGreaterThan(
        6 * 24 * 60 * 60,
    );

    const login = await request(app)
        .post("/api/auth/login")
        .send({ username: "userone", password: STRONG_PASSWORD });
    expect(login.status).toBe(200);
    expect(JSON.stringify(login.body).toLowerCase()).not.toContain("password");

    const wrongPassword = await request(app)
        .post("/api/auth/login")
        .send({ username: "userone", password: "WrongPass!1" });
    expect(wrongPassword.status).toBe(401);

    const wrongUsername = await request(app)
        .post("/api/auth/login")
        .send({ username: "missinguser", password: STRONG_PASSWORD });
    expect(wrongUsername.status).toBe(401);
    expect(wrongUsername.body.error.message).toBe(
        wrongPassword.body.error.message,
    );

    const emailLogin = await request(app)
        .post("/api/auth/login")
        .send({ username: "user@example.com", password: STRONG_PASSWORD });
    expect(emailLogin.status).toBe(400);

    const missingToken = await request(app).get("/api/auth/me");
    expect(missingToken.status).toBe(401);
    const invalidToken = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid.token.value");
    expect(invalidToken.status).toBe(401);
    const wrongSecretToken = jwtHelper.signPayload(
        { sub: "1", role: "user" },
        "other-secret-0123456789abcdefghij",
        { expiresIn: "1h" },
    );
    const wrongSecret = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${wrongSecretToken}`);
    expect(wrongSecret.status).toBe(401);

    const expiredToken = jwtHelper.signPayload(
        {
            sub: String(register.body.data.user.id),
            role: "user",
        },
        TEST_ENV.JWT_SECRET,
        { expiresIn: -10 },
    );
    const expired = await request(app)
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);
});

test("role guard memakai role terkini dari database dan menolak non-admin dengan 403", async () => {
    const user = await createUser({
        username: "userone",
        email: "userone@example.com",
    });
    const login = await request(app)
        .post("/api/auth/login")
        .send({ username: user.username, password: STRONG_PASSWORD });
    expect(login.status).toBe(200);
    const token = login.body.data.token;

    const noToken = await request(app).get("/api/admin/users");
    expect(noToken.status).toBe(401);

    const forbidden = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${token}`);
    expect(forbidden.status).toBe(403);

    const promoted = await db.User.findOne({ where: { id: user.id } });
    await promoted.update({ role: "admin" });
    const adminNow = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${token}`);
    expect(adminNow.status).toBe(200);
});
