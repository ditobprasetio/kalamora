"use strict";

const {
    db,
    app,
    request,
    fakeImageKit,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
    loginAs,
    createTemplateDirect,
    createPhotoDirect,
} = require("./helpers");

function createTemplateRequest(token, fields = {}) {
    let req = request(app)
        .post("/api/admin/templates")
        .set("Authorization", `Bearer ${token}`)
        .attach(
            "image",
            Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]),
            {
                filename: "client-original.jpg",
                contentType: "image/jpeg",
            },
        );
    for (const [key, value] of Object.entries(fields)) {
        req = req.field(
            key,
            typeof value === "string" ? value : JSON.stringify(value),
        );
    }
    return req;
}

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
    fakeImageKit.reset();
});

test("admin CRUD template, ganti background, dan publik hanya template aktif", async () => {
    const admin = await createUser({
        username: "adminone",
        email: "admin@example.com",
        role: "admin",
    });
    const user = await createUser();
    const adminToken = await loginAs(admin.username);
    const userToken = await loginAs(user.username);

    const emptyList = await request(app)
        .get("/api/admin/templates")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(emptyList.status).toBe(200);
    expect(emptyList.body.data).toEqual([]);
    expect(emptyList.body.meta.total).toBe(0);

    const badPagination = await request(app)
        .get("/api/admin/templates?limit=101")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(badPagination.status).toBe(400);
    const unknownQuery = await request(app)
        .get("/api/admin/templates?foo=bar")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(unknownQuery.status).toBe(400);

    const create = await createTemplateRequest(adminToken, {
        name: "Studio Classic",
        slots: [
            { x: 0, y: 0, w: 50, h: 100 },
            { x: 50, y: 0, w: 50, h: 100 },
        ],
    });
    expect(create.status).toBe(201);
    const template = create.body.data.template;
    expect(template.name).toBe("Studio Classic");
    expect(template.slug).toBe("studio-classic");
    expect(template.width).toBe(1000);
    expect(template.height).toBe(1500);
    expect(template.isActive).toBe(true);
    expect(template.slots).toHaveLength(2);
    expect(fakeImageKit.state.uploads).toHaveLength(1);
    expect(fakeImageKit.state.uploads[0].folder).toBe("/kalamora/templates");
    expect(fakeImageKit.state.uploads[0].mimeType).toBe("image/jpeg");
    expect(fakeImageKit.state.uploads[0].fileName).toMatch(
        /^tpl-[0-9a-f-]+\.jpg$/,
    );
    expect(fakeImageKit.state.uploads[0].fileName).not.toBe(
        "client-original.jpg",
    );

    const duplicate = await createTemplateRequest(adminToken, {
        name: "studio classic",
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
    });
    expect(duplicate.status).toBe(409);
    expect(fakeImageKit.state.uploads).toHaveLength(1);

    const invalidSlots = await createTemplateRequest(adminToken, {
        name: "Bad Slots",
        slots: [
            { x: 0, y: 0, w: 60, h: 60 },
            { x: 20, y: 20, w: 30, h: 30 },
        ],
    });
    expect(invalidSlots.status).toBe(400);

    const spoofResponse = await request(app)
        .post("/api/admin/templates")
        .set("Authorization", `Bearer ${adminToken}`)
        .attach(
            "image",
            Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
            {
                filename: "spoof.jpg",
                contentType: "image/jpeg",
            },
        )
        .field("name", "Spoof File")
        .field("slots", JSON.stringify([{ x: 0, y: 0, w: 50, h: 50 }]));
    expect(spoofResponse.status).toBe(400);

    const second = await createTemplateRequest(adminToken, {
        name: "Alpha Frame",
        slots: [{ x: 0, y: 0, w: 100, h: 100 }],
    });
    expect(second.status).toBe(201);
    const secondTemplate = second.body.data.template;

    const userCreateForbidden = await createTemplateRequest(userToken, {
        name: "Forbidden",
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
    });
    expect(userCreateForbidden.status).toBe(403);

    const publicList = await request(app)
        .get("/api/templates")
        .set("Authorization", `Bearer ${userToken}`);
    expect(publicList.status).toBe(200);
    expect(publicList.body.data.map((item) => item.name)).toEqual([
        "Alpha Frame",
        "Studio Classic",
    ]);
    expect(publicList.body.meta.total).toBe(2);

    const patchEmpty = await request(app)
        .patch(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({});
    expect(patchEmpty.status).toBe(400);
    const patchUnknown = await request(app)
        .patch(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ foo: "bar" });
    expect(patchUnknown.status).toBe(400);
    const patchBadParam = await request(app)
        .patch("/api/admin/templates/abc")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ isActive: false });
    expect(patchBadParam.status).toBe(400);
    const patchMissing = await request(app)
        .patch("/api/admin/templates/99999")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ isActive: false });
    expect(patchMissing.status).toBe(404);

    const patch = await request(app)
        .patch(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
            name: "Studio Renamed",
            slots: [{ x: 10, y: 10, w: 80, h: 80 }],
            isActive: false,
        });
    expect(patch.status).toBe(200);
    expect(patch.body.data.template.name).toBe("Studio Renamed");
    expect(patch.body.data.template.slug).toBe("studio-renamed");
    expect(patch.body.data.template.isActive).toBe(false);
    expect(patch.body.data.template.slots[0].w).toBe(80);

    const renameConflict = await request(app)
        .patch(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "alpha frame" });
    expect(renameConflict.status).toBe(409);

    const publicAfterDeactivate = await request(app)
        .get("/api/templates")
        .set("Authorization", `Bearer ${userToken}`);
    expect(publicAfterDeactivate.body.data.map((item) => item.name)).toEqual([
        "Alpha Frame",
    ]);
    const adminList = await request(app)
        .get("/api/admin/templates")
        .set("Authorization", `Bearer ${adminToken}`);
    expect(adminList.body.meta.total).toBe(2);

    const oldSecondFileId = fakeImageKit.state.uploads[1].fileId;
    const replaced = await request(app)
        .put(`/api/admin/templates/${secondTemplate.id}/image`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), {
            filename: "new.jpg",
            contentType: "image/jpeg",
        });
    expect(replaced.status).toBe(200);
    expect(fakeImageKit.state.uploads).toHaveLength(3);
    expect(fakeImageKit.state.uploads[2].folder).toBe("/kalamora/templates");
    expect(replaced.body.data.template.imageUrl).not.toBe(
        secondTemplate.imageUrl,
    );
    const job = await db.ImageDeletionJob.findOne({
        where: { file_id: oldSecondFileId },
    });
    expect(job).toBeTruthy();

    const replaceMissing = await request(app)
        .put("/api/admin/templates/99999/image")
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), {
            filename: "new.jpg",
            contentType: "image/jpeg",
        });
    expect(replaceMissing.status).toBe(404);
});

test("validasi create template, rename menjaga snapshot foto, dan hard delete template", async () => {
    const admin = await createUser({
        username: "adminvalid",
        email: "adminvalid@example.com",
        role: "admin",
    });
    const user = await createUser({
        username: "photouser",
        email: "photouser@example.com",
    });
    const adminToken = await loginAs(admin.username);
    const template = await createTemplateDirect({
        name: "Old Frame",
        slug: "old-frame",
    });
    const photo = await createPhotoDirect(user, template);
    const slots = [{ x: 0, y: 0, w: 50, h: 50 }];

    const invalidRequests = [
        await createTemplateRequest(adminToken, {
            name: "Empty Slots",
            slots: [],
        }),
        await createTemplateRequest(adminToken, {
            name: "Too Many Slots",
            slots: Array.from({ length: 7 }, (_, index) => ({
                x: index * 10,
                y: 0,
                w: 10,
                h: 10,
            })),
        }),
        await createTemplateRequest(adminToken, {
            name: "Unknown Field",
            slots,
            isActive: true,
        }),
    ];
    for (const response of invalidRequests) {
        expect(response.status).toBe(400);
    }

    const nonImage = await request(app)
        .post("/api/admin/templates")
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from("plain text"), {
            filename: "a.txt",
            contentType: "text/plain",
        })
        .field("name", "Non Image")
        .field("slots", JSON.stringify(slots));
    expect(nonImage.status).toBe(400);

    const oversized = await request(app)
        .post("/api/admin/templates")
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.alloc(10 * 1024 * 1024 + 1, 0xff), {
            filename: "big.jpg",
            contentType: "image/jpeg",
        })
        .field("name", "Oversized Frame")
        .field("slots", JSON.stringify(slots));
    expect(oversized.status).toBe(413);

    expect(fakeImageKit.state.uploads).toHaveLength(0);
    expect(await db.Template.count()).toBe(1);

    const renamed = await request(app)
        .patch(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "New Frame" });
    expect(renamed.status).toBe(200);
    expect(renamed.body.data.template.slug).toBe("new-frame");

    const photoRow = await db.Photo.findByPk(photo.id);
    expect(photoRow.template_name).toBe("Old Frame");
    expect(photoRow.template_slug).toBe("old-frame");

    const userToken = await loginAs(user.username);
    const forbidden = await request(app)
        .delete(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${userToken}`);
    expect(forbidden.status).toBe(403);
    expect(await db.Template.findByPk(template.id)).toBeTruthy();

    const remove = await request(app)
        .delete(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`);
    expect(remove.status).toBe(204);
    expect(remove.body).toEqual({});
    expect(await db.Template.findByPk(template.id)).toBeNull();

    const job = await db.ImageDeletionJob.findOne({
        where: { file_id: template.image_file_id },
    });
    expect(job).toBeTruthy();
    expect(await db.ImageDeletionJob.count()).toBe(1);

    const photoAfterDelete = await db.Photo.findByPk(photo.id);
    expect(photoAfterDelete).toBeTruthy();
    expect(photoAfterDelete.template_id).toBeNull();
    expect(photoAfterDelete.template_name).toBe("Old Frame");
    expect(photoAfterDelete.template_slug).toBe("old-frame");
    expect(photoAfterDelete.image_file_id).toBe(photo.image_file_id);
    expect(job.file_id).not.toBe(photo.image_file_id);

    const removeMissing = await request(app)
        .delete(`/api/admin/templates/${template.id}`)
        .set("Authorization", `Bearer ${adminToken}`);
    expect(removeMissing.status).toBe(404);
    expect(removeMissing.body.error.code).toBe("TEMPLATE_NOT_FOUND");

    const recreated = await createTemplateRequest(adminToken, {
        name: "New Frame",
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
    });
    expect(recreated.status).toBe(201);
    expect(recreated.body.data.template.slug).toBe("new-frame");
});

test("dimensi template lebih dari 4096 px ditolak dan file dibersihkan", async () => {
    const admin = await createUser({
        username: "admindim",
        email: "admindim@example.com",
        role: "admin",
    });
    const adminToken = await loginAs(admin.username);
    const slots = [{ x: 0, y: 0, w: 50, h: 50 }];

    fakeImageKit.state.nextUpload = { width: 4097, height: 1500 };
    const tooWide = await createTemplateRequest(adminToken, {
        name: "Too Wide",
        slots,
    });
    expect(tooWide.status).toBe(422);
    expect(tooWide.body.error.code).toBe("TEMPLATE_DIMENSIONS_TOO_LARGE");
    expect(await db.Template.count()).toBe(0);
    expect(fakeImageKit.state.deleted).toContain(
        fakeImageKit.state.uploads[0].fileId,
    );

    fakeImageKit.state.nextUpload = { width: 1000, height: 4097 };
    const tooTall = await createTemplateRequest(adminToken, {
        name: "Too Tall",
        slots,
    });
    expect(tooTall.status).toBe(422);
    expect(tooTall.body.error.code).toBe("TEMPLATE_DIMENSIONS_TOO_LARGE");
    expect(await db.Template.count()).toBe(0);
    expect(fakeImageKit.state.deleted).toContain(
        fakeImageKit.state.uploads[1].fileId,
    );

    fakeImageKit.state.nextUpload = { width: 4096, height: 4096 };
    const boundary = await createTemplateRequest(adminToken, {
        name: "Boundary Frame",
        slots,
    });
    expect(boundary.status).toBe(201);
    expect(boundary.body.data.template.width).toBe(4096);
    expect(boundary.body.data.template.height).toBe(4096);
});

test("ganti background terlalu besar ditolak tanpa mengubah template lama", async () => {
    const admin = await createUser({
        username: "adminreplace",
        email: "adminreplace@example.com",
        role: "admin",
    });
    const adminToken = await loginAs(admin.username);
    const template = await createTemplateDirect({
        name: "Keep Frame",
        slug: "keep-frame",
    });
    const oldFileId = template.image_file_id;

    fakeImageKit.state.nextUpload = { width: 4097, height: 1000 };
    const response = await request(app)
        .put(`/api/admin/templates/${template.id}/image`)
        .set("Authorization", `Bearer ${adminToken}`)
        .attach("image", Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), {
            filename: "new.jpg",
            contentType: "image/jpeg",
        });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe("TEMPLATE_DIMENSIONS_TOO_LARGE");
    expect(fakeImageKit.state.deleted).toContain(
        fakeImageKit.state.uploads[0].fileId,
    );
    const row = await db.Template.findByPk(template.id);
    expect(row.image_file_id).toBe(oldFileId);
    expect(row.image_url).toBe(template.image_url);
    expect(await db.ImageDeletionJob.count()).toBe(0);
});

test("create template membersihkan file saat pencarian slug retry gagal", async () => {
    const admin = await createUser({
        username: "admincleanup",
        email: "admincleanup@example.com",
        role: "admin",
    });
    const adminToken = await loginAs(admin.username);
    const slots = [{ x: 0, y: 0, w: 50, h: 50 }];
    const findOneSpy = jest
        .spyOn(db.Template, "findOne")
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(null)
        .mockRejectedValueOnce(new Error("slug lookup failed"));
    const createSpy = jest
        .spyOn(db.Template, "create")
        .mockRejectedValueOnce(
            Object.assign(
                new Error(
                    "duplicate key value violates unique constraint templates_slug_key",
                ),
                {
                    name: "SequelizeUniqueConstraintError",
                    fields: { slug: "retry-frame" },
                },
            ),
        );
    try {
        const response = await createTemplateRequest(adminToken, {
            name: "Retry Frame",
            slots,
        });
        expect(response.status).toBe(500);
        expect(fakeImageKit.state.uploads).toHaveLength(1);
        expect(fakeImageKit.state.deleted).toContain(
            fakeImageKit.state.uploads[0].fileId,
        );
        expect(await db.Template.count()).toBe(0);
    } finally {
        findOneSpy.mockRestore();
        createSpy.mockRestore();
    }
});
