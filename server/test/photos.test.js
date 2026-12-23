"use strict";

const {
    db,
    app,
    request,
    fakeImageKit,
    DAY_MS,
    VALID_JPEG,
    VALID_PNG,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
    loginAs,
    createTemplateDirect,
    createPhotoDirect,
    waitForFreshSecond,
    randomUUID,
} = require("./helpers");
const { formatWibTimestamp } = require("../helpers/constants");

function postPhoto(
    token,
    {
        templateId,
        buffer = VALID_JPEG,
        contentType = "image/jpeg",
        filename = "a.jpg",
        fields = {},
        noFile = false,
    } = {},
) {
    let req = request(app)
        .post("/api/photos")
        .set("Authorization", `Bearer ${token}`);
    if (!noFile) {
        req = req.attach("image", buffer, { filename, contentType });
    }
    if (templateId !== undefined)
        req = req.field("templateId", String(templateId));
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

test("upload foto valid, nama file WIB dengan suffix _2, dan isolasi galeri user", async () => {
    const userA = await createUser({
        username: "usera",
        email: "usera@example.com",
        storageKey: randomUUID(),
    });
    const userB = await createUser({
        username: "userb",
        email: "userb@example.com",
        storageKey: randomUUID(),
    });
    const template = await createTemplateDirect();
    const tokenA = await loginAs(userA.username);
    const tokenB = await loginAs(userB.username);

    const missingFile = await postPhoto(tokenA, {
        templateId: template.id,
        noFile: true,
    });
    expect(missingFile.status).toBe(400);

    const extraResponse = await postPhoto(tokenA, {
        templateId: template.id,
        fields: { userId: "1" },
    });
    expect(extraResponse.status).toBe(400);

    const badMagicResponse = await postPhoto(tokenA, {
        templateId: template.id,
        buffer: Buffer.from("not an image"),
        contentType: "image/jpeg",
    });
    expect(badMagicResponse.status).toBe(400);

    const pngResponse = await postPhoto(tokenA, {
        templateId: template.id,
        buffer: VALID_PNG,
        contentType: "image/png",
        filename: "photo.png",
    });
    expect(pngResponse.status).toBe(400);
    expect(pngResponse.body.error.code).toBe("INVALID_FILE_TYPE");

    const tooBigResponse = await postPhoto(tokenA, {
        templateId: template.id,
        buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 0xff),
        contentType: "image/jpeg",
        filename: "big.jpg",
    });
    expect(tooBigResponse.status).toBe(413);

    const missingTemplate = await postPhoto(tokenA, { templateId: 99999 });
    expect(missingTemplate.status).toBe(404);

    const inactiveTemplate = await createTemplateDirect({
        name: "Inactive Template",
        slug: "inactive-template",
        isActive: false,
    });
    const inactiveResponse = await postPhoto(tokenA, {
        templateId: inactiveTemplate.id,
    });
    expect(inactiveResponse.status).toBe(422);
    expect(fakeImageKit.state.uploads).toHaveLength(0);

    await waitForFreshSecond();
    const first = await postPhoto(tokenA, { templateId: template.id });
    expect(first.status).toBe(201);
    const photoOne = first.body.data.photo;
    expect(photoOne.templateId).toBe(template.id);
    expect(photoOne.templateName).toBe(template.name);
    expect(photoOne.templateSlug).toBe(template.slug);
    expect(photoOne.width).toBe(1000);
    expect(photoOne.height).toBe(1500);
    expect(photoOne.fileSizeBytes).toBe(VALID_JPEG.length);
    expect(photoOne.downloadUrl).toContain("ik-attachment=true");
    expect(photoOne.fileName).toMatch(
        /^usera_template-satu_\d{4}-\d{2}-\d{2}-\d{2}-\d{2}-\d{2}\.jpg$/,
    );
    expect(
        new Date(photoOne.expiresAt).getTime() -
            new Date(photoOne.createdAt).getTime(),
    ).toBe(30 * DAY_MS);
    expect(JSON.stringify(first.body).toLowerCase()).not.toContain("password");

    const second = await postPhoto(tokenA, { templateId: template.id });
    expect(second.status).toBe(201);
    const photoTwo = second.body.data.photo;
    expect(photoTwo.fileName).toBe(
        photoOne.fileName.replace(/\.jpg$/, "_2.jpg"),
    );

    const uploadRecord = fakeImageKit.state.uploads.find(
        (item) => item.fileName === photoOne.fileName,
    );
    expect(uploadRecord).toBeTruthy();
    expect(uploadRecord.folder).toBe(`/kalamora/photos/${userA.storage_key}`);
    expect(uploadRecord.mimeType).toBe("image/jpeg");
    expect(uploadRecord.fileName).toBe(photoOne.fileName);
    expect(photoOne.fileName).not.toContain("client-original");
    expect(formatWibTimestamp(new Date(photoOne.createdAt)).slice(0, 10)).toBe(
        photoOne.fileName.split("_")[2].slice(0, 10),
    );

    const photoB = await createPhotoDirect(userB, template);
    const expiredA = await createPhotoDirect(userA, template, {
        created_at: new Date(Date.now() - 31 * DAY_MS),
        expires_at: new Date(Date.now() - DAY_MS),
    });

    const listA = await request(app)
        .get("/api/photos")
        .set("Authorization", `Bearer ${tokenA}`);
    expect(listA.status).toBe(200);
    expect(listA.body.meta.total).toBe(2);
    expect(listA.body.data.map((p) => p.id).sort((a, b) => a - b)).toEqual(
        [photoOne.id, photoTwo.id].sort((a, b) => a - b),
    );
    expect(
        listA.body.data.some((p) => p.id === photoB.id || p.id === expiredA.id),
    ).toBe(false);

    const listB = await request(app)
        .get("/api/photos")
        .set("Authorization", `Bearer ${tokenB}`);
    expect(listB.body.meta.total).toBe(1);
    expect(listB.body.data[0].id).toBe(photoB.id);

    const deleteOthers = await request(app)
        .delete(`/api/photos/${photoB.id}`)
        .set("Authorization", `Bearer ${tokenA}`);
    expect(deleteOthers.status).toBe(404);
    expect(await db.Photo.findByPk(photoB.id)).toBeTruthy();

    const deleteExpired = await request(app)
        .delete(`/api/photos/${expiredA.id}`)
        .set("Authorization", `Bearer ${tokenA}`);
    expect(deleteExpired.status).toBe(404);
    expect(await db.Photo.findByPk(expiredA.id)).toBeTruthy();

    const photoOneRow = await db.Photo.findByPk(photoOne.id);
    expect(photoOneRow).toBeTruthy();
    const deleteOwn = await request(app)
        .delete(`/api/photos/${photoOne.id}`)
        .set("Authorization", `Bearer ${tokenA}`);
    expect(deleteOwn.status).toBe(204);
    expect(await db.Photo.findByPk(photoOne.id)).toBeNull();
    const job = await db.ImageDeletionJob.findOne({
        where: { file_id: photoOneRow.image_file_id },
    });
    expect(job).toBeTruthy();
    const deleteAgain = await request(app)
        .delete(`/api/photos/${photoOne.id}`)
        .set("Authorization", `Bearer ${tokenA}`);
    expect(deleteAgain.status).toBe(404);
    const invalidId = await request(app)
        .delete("/api/photos/abc")
        .set("Authorization", `Bearer ${tokenA}`);
    expect(invalidId.status).toBe(400);

    const admin = await createUser({
        username: "adminphoto",
        email: "adminphoto@example.com",
        role: "admin",
    });
    const adminToken = await loginAs(admin.username);
    const adminDeleteOther = await request(app)
        .delete(`/api/photos/${photoB.id}`)
        .set("Authorization", `Bearer ${adminToken}`);
    expect(adminDeleteOther.status).toBe(404);
});

test("dimensi mismatch 422 membersihkan file dan enqueue job bila hapus gagal", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);

    fakeImageKit.state.nextUpload = { width: 900, height: 1500 };
    fakeImageKit.state.deleteErrors.push(new Error("imagekit delete down"));
    const mismatch = await postPhoto(token, { templateId: template.id });
    expect(mismatch.status).toBe(422);
    expect(mismatch.body.error.code).toBe("DIMENSION_MISMATCH");
    expect(await db.Photo.count()).toBe(0);
    expect(fakeImageKit.state.uploads).toHaveLength(1);
    expect(fakeImageKit.state.deleteCalls).toHaveLength(1);
    const jobs = await db.ImageDeletionJob.findAll();
    expect(jobs).toHaveLength(1);
    expect(jobs[0].file_id.startsWith("fake_file_")).toBe(true);

    fakeImageKit.state.nextUpload = { width: 1000, height: 900 };
    const mismatchClean = await postPhoto(token, { templateId: template.id });
    expect(mismatchClean.status).toBe(422);
    expect(await db.ImageDeletionJob.count()).toBe(1);
    expect(fakeImageKit.state.deleted).toHaveLength(1);
});

test("kegagalan insert foto setelah upload membersihkan file ImageKit", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);
    const originalCreate = db.Photo.create;
    db.Photo.create = async () => {
        throw new Error("insert gagal");
    };
    try {
        const response = await postPhoto(token, { templateId: template.id });
        expect(response.status).toBe(500);
        expect(response.body.error.code).toBe("INTERNAL_ERROR");
        expect(JSON.stringify(response.body)).not.toContain("insert gagal");
        expect(fakeImageKit.state.uploads).toHaveLength(1);
        expect(fakeImageKit.state.deleted).toHaveLength(1);
        expect(fakeImageKit.state.deleted[0].startsWith("fake_file_")).toBe(
            true,
        );
        expect(await db.Photo.count()).toBe(0);
    } finally {
        db.Photo.create = originalCreate;
    }
});

test("kegagalan insert DB meninggalkan job hapus untuk file yang terunggah", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);
    const originalCreate = db.Photo.create;
    db.Photo.create = async () => {
        throw new Error("insert gagal");
    };
    try {
        const response = await postPhoto(token, { templateId: template.id });
        expect(response.status).toBe(500);
        expect(fakeImageKit.state.uploads).toHaveLength(1);
        const uploadedFileId = fakeImageKit.state.uploads[0].fileId;
        const job = await db.ImageDeletionJob.findOne({
            where: { file_id: uploadedFileId },
        });
        expect(job).toBeTruthy();
    } finally {
        db.Photo.create = originalCreate;
    }
});

test("kegagalan upload ImageKit membalas 502 tanpa membuat row foto", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);

    fakeImageKit.state.uploadError = new Error("imagekit upload down");
    const response = await postPhoto(token, { templateId: template.id });
    expect(response.status).toBe(502);
    expect(response.body.error.code).toBe("IMAGEKIT_UPLOAD_FAILED");
    expect(await db.Photo.count()).toBe(0);
    expect(await db.ImageDeletionJob.count()).toBe(0);
});

test("replay clientRequestId sama untuk user sama membalas 200 foto yang sama tanpa upload ulang", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);
    const clientRequestId = "photo_req_12345";

    const first = await postPhoto(token, {
        templateId: template.id,
        fields: { clientRequestId },
    });
    expect(first.status).toBe(201);
    expect(fakeImageKit.state.uploads).toHaveLength(1);

    const second = await postPhoto(token, {
        templateId: template.id,
        fields: { clientRequestId },
    });
    expect(second.status).toBe(200);
    expect(second.body.data.photo.id).toBe(first.body.data.photo.id);
    expect(fakeImageKit.state.uploads).toHaveLength(1);
    expect(await db.Photo.count()).toBe(1);
    const row = await db.Photo.findOne();
    expect(row.client_request_id).toBe(clientRequestId);
});

test("clientRequestId invalid ditolak 400 tanpa upload dan tanpa row", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);

    for (const clientRequestId of ["short", "bad id!", "x".repeat(65)]) {
        const response = await postPhoto(token, {
            templateId: template.id,
            fields: { clientRequestId },
        });
        expect(response.status).toBe(400);
    }
    expect(fakeImageKit.state.uploads).toHaveLength(0);
    expect(await db.Photo.count()).toBe(0);
});

test("clientRequestId sama untuk user berbeda membuat foto baru masing-masing", async () => {
    const userA = await createUser({
        username: "usera",
        email: "usera@example.com",
        storageKey: randomUUID(),
    });
    const userB = await createUser({
        username: "userb",
        email: "userb@example.com",
        storageKey: randomUUID(),
    });
    const template = await createTemplateDirect();
    const tokenA = await loginAs(userA.username);
    const tokenB = await loginAs(userB.username);
    const clientRequestId = "shared_req_12345";

    const first = await postPhoto(tokenA, {
        templateId: template.id,
        fields: { clientRequestId },
    });
    const second = await postPhoto(tokenB, {
        templateId: template.id,
        fields: { clientRequestId },
    });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.photo.id).not.toBe(second.body.data.photo.id);
    expect(await db.Photo.count()).toBe(2);
    expect(fakeImageKit.state.uploads).toHaveLength(2);
});

test("tanpa clientRequestId dua upload tetap membuat dua foto", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);

    const first = await postPhoto(token, { templateId: template.id });
    const second = await postPhoto(token, { templateId: template.id });
    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.data.photo.id).not.toBe(second.body.data.photo.id);
    expect(await db.Photo.count()).toBe(2);
});

test("balapan dua request dengan clientRequestId sama hanya membuat satu foto", async () => {
    const user = await createUser();
    const template = await createTemplateDirect();
    const token = await loginAs(user.username);
    const clientRequestId = "race_req_12345";

    const [first, second] = await Promise.all([
        postPhoto(token, {
            templateId: template.id,
            fields: { clientRequestId },
        }),
        postPhoto(token, {
            templateId: template.id,
            fields: { clientRequestId },
        }),
    ]);
    expect([first.status, second.status].sort()).toEqual([200, 201]);
    expect(first.body.data.photo.id).toBe(second.body.data.photo.id);
    expect(await db.Photo.count()).toBe(1);
    for (const uploaded of fakeImageKit.state.uploads) {
        const row = await db.Photo.findOne({ where: { image_file_id: uploaded.fileId } });
        if (!row) {
            const job = await db.ImageDeletionJob.findOne({
                where: { file_id: uploaded.fileId },
            });
            expect(job).toBeTruthy();
        }
    }
});
