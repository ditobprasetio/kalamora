"use strict";

const {
    db,
    app,
    request,
    ensureSchema,
    resetDb,
    closeTestDatabase,
} = require("./helpers");
const bcrypt = require("../helpers/bcrypt");

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
});

test("seeder admin idempotent dan menolak password lemah", async () => {
    const seeder = require("../seeders/20261219000002-seed-admin");
    const previous = {
        username: process.env.ADMIN_USERNAME,
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
    };
    try {
        process.env.ADMIN_USERNAME = "seedadmin";
        process.env.ADMIN_EMAIL = "seedadmin@example.com";
        process.env.ADMIN_PASSWORD = "SeedPass!2345";
        await seeder.up();
        await seeder.up();
        const admins = await db.User.scope("withPassword").findAll({
            where: { role: "admin" },
        });
        expect(admins).toHaveLength(1);
        expect(admins[0].username).toBe("seedadmin");
        expect(admins[0].email).toBe("seedadmin@example.com");
        await expect(
            bcrypt.compare("SeedPass!2345", admins[0].password_hash),
        ).resolves.toBe(true);

        const login = await request(app)
            .post("/api/auth/login")
            .send({ username: "seedadmin", password: "SeedPass!2345" });
        expect(login.status).toBe(200);
        expect(login.body.data.user.role).toBe("admin");
        expect(JSON.stringify(login.body).toLowerCase()).not.toContain(
            "password",
        );

        const savedEmail = process.env.ADMIN_EMAIL;
        delete process.env.ADMIN_EMAIL;
        await expect(seeder.up()).rejects.toThrow(/ADMIN_EMAIL/);
        process.env.ADMIN_EMAIL = savedEmail;

        process.env.ADMIN_USERNAME = "seedadminnew";
        process.env.ADMIN_PASSWORD = "SeedPass!3456";
        await seeder.up();
        expect(await db.User.count()).toBe(1);
        const updated = await db.User.scope("withPassword").findOne({
            where: { email: "seedadmin@example.com" },
        });
        expect(updated.username).toBe("seedadminnew");
        expect(updated.role).toBe("admin");
        await expect(
            bcrypt.compare("SeedPass!2345", updated.password_hash),
        ).resolves.toBe(false);
        await expect(
            bcrypt.compare("SeedPass!3456", updated.password_hash),
        ).resolves.toBe(true);

        process.env.ADMIN_USERNAME = "seedadmin2";
        process.env.ADMIN_EMAIL = "seedadmin2@example.com";
        process.env.ADMIN_PASSWORD = "weak";
        await expect(seeder.up()).rejects.toThrow(/ADMIN_PASSWORD/);
    } finally {
        const restore = {
            ADMIN_USERNAME: previous.username,
            ADMIN_EMAIL: previous.email,
            ADMIN_PASSWORD: previous.password,
        };
        for (const [key, value] of Object.entries(restore)) {
            if (value === undefined) delete process.env[key];
            else process.env[key] = value;
        }
    }
});
