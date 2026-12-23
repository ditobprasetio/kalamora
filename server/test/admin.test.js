"use strict";

const {
    app,
    request,
    DAY_MS,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
    loginAs,
    createTemplateDirect,
    createPhotoDirect,
} = require("./helpers");

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
});

test("admin melihat semua user tanpa password_hash dan semua foto aktif dengan owner", async () => {
    const admin = await createUser({
        username: "adminlist",
        email: "adminlist@example.com",
        role: "admin",
    });
    const userA = await createUser({
        username: "listusera",
        email: "listusera@example.com",
    });
    const userB = await createUser({
        username: "listuserb",
        email: "listuserb@example.com",
    });
    const template = await createTemplateDirect();
    const activeA = await createPhotoDirect(userA, template);
    const activeB = await createPhotoDirect(userB, template);
    const expiredB = await createPhotoDirect(userB, template, {
        created_at: new Date(Date.now() - 31 * DAY_MS),
        expires_at: new Date(Date.now() - DAY_MS),
    });
    const adminToken = await loginAs(admin.username);

    const users = await request(app)
        .get("/api/admin/users")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(users.status).toBe(200);
    expect(users.body.meta.total).toBe(3);
    expect(JSON.stringify(users.body).toLowerCase()).not.toContain("password");
    for (const item of users.body.data) {
        expect(Object.keys(item).sort()).toEqual([
            "createdAt",
            "email",
            "id",
            "role",
            "username",
        ]);
    }

    const photos = await request(app)
        .get("/api/admin/photos?limit=10&page=1")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(photos.status).toBe(200);
    expect(photos.body.meta.total).toBe(2);
    expect(
        photos.body.data.map((item) => item.id).sort((a, b) => a - b),
    ).toEqual([activeA.id, activeB.id].sort((a, b) => a - b));
    for (const item of photos.body.data) {
        expect(item.owner).toBeTruthy();
        expect(Object.keys(item.owner).sort()).toEqual([
            "email",
            "id",
            "username",
        ]);
        expect(item.templateName).toBeTruthy();
        expect(item.templateSlug).toBeTruthy();
        expect(item.downloadUrl).toContain("ik-attachment=true");
    }
    expect(photos.body.data.some((item) => item.id === expiredB.id)).toBe(
        false,
    );
});

test("admin memfilter foto berdasarkan userId valid dan menolak userId invalid", async () => {
    const admin = await createUser({
        username: "adminfilter",
        email: "adminfilter@example.com",
        role: "admin",
    });
    const userA = await createUser({
        username: "filterusera",
        email: "filterusera@example.com",
    });
    const userB = await createUser({
        username: "filteruserb",
        email: "filteruserb@example.com",
    });
    const template = await createTemplateDirect();
    const photoA = await createPhotoDirect(userA, template);
    const photoB = await createPhotoDirect(userB, template);
    const adminToken = await loginAs(admin.username);

    const filtered = await request(app)
        .get(`/api/admin/photos?userId=${userA.id}`)
        .set("Authorization", `Bearer ${adminToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.meta.total).toBe(1);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].id).toBe(photoA.id);
    expect(filtered.body.data[0].owner).toEqual({
        id: userA.id,
        username: userA.username,
        email: userA.email,
    });

    const all = await request(app)
        .get("/api/admin/photos")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(all.status).toBe(200);
    expect(all.body.meta.total).toBe(2);
    expect(
        all.body.data.map((item) => item.id).sort((a, b) => a - b),
    ).toEqual([photoA.id, photoB.id].sort((a, b) => a - b));

    const emptyFilter = await request(app)
        .get("/api/admin/photos?userId=")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(emptyFilter.status).toBe(200);
    expect(emptyFilter.body.meta.total).toBe(2);

    for (const raw of ["abc", "0", "-1"]) {
        const invalid = await request(app)
            .get(`/api/admin/photos?userId=${raw}`)
            .set("Authorization", `Bearer ${adminToken}`);
        expect(invalid.status).toBe(400);
        expect(invalid.body.error.code).toBe("VALIDATION_ERROR");
    }
});
