"use strict";

const {
    db,
    VALID_HASH,
    STRONG_PASSWORD,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
    randomUUID,
} = require("./helpers");
const bcrypt = require("../helpers/bcrypt");

async function expectInvalidModel(instance, pattern) {
    await expect(instance.validate()).rejects.toThrow(pattern);
}

async function expectDbRejects(promise, expectedCode) {
    let error;
    try {
        await promise;
    } catch (err) {
        error = err;
    }
    expect(error).toBeDefined();
    const code =
        (error && error.parent && error.parent.code) ||
        (error && error.original && error.original.code) ||
        (error && error.code);
    expect(code).toBe(expectedCode);
}

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

beforeEach(async () => {
    await resetDb();
});

test("model User memvalidasi kolom dan menyimpan hash password", async () => {
    const base = {
        username: "validuser",
        email: "valid@example.com",
        password_hash: VALID_HASH,
        role: "user",
        storage_key: randomUUID(),
    };
    const invalidCases = [
        [{ ...base, username: "ValidUser" }, /huruf kecil/i],
        [{ ...base, username: "ab" }, /username/i],
        [{ ...base, username: "-bad" }, /username/i],
        [{ ...base, email: "bukan-email" }, /email/i],
        [{ ...base, email: "Upper@Example.com" }, /huruf kecil/i],
        [{ ...base, role: "superadmin" }, /role/i],
        [
            { ...base, storage_key: "00000000-0000-1000-8000-000000000000" },
            /UUID/i,
        ],
        [{ ...base, password_hash: "not-a-hash" }, /password_hash/i],
        [{ ...base, created_at: "not-a-date" }, /created_at/i],
    ];
    for (const [attrs, pattern] of invalidCases) {
        await expectInvalidModel(db.User.build(attrs), pattern);
    }

    for (const weak of [
        "short1!",
        "12345678!",
        "NoNumber!x",
        "NoSpecial1x",
        "A1!" + "a".repeat(70),
    ]) {
        await expectInvalidModel(
            db.User.build({ ...base, password: weak }),
            /Password/i,
        );
    }

    const user = await createUser();
    expect(user.password_hash).toMatch(/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/);
    expect(user.password_hash).not.toBe(STRONG_PASSWORD);
    await expect(
        bcrypt.compare(STRONG_PASSWORD, user.password_hash),
    ).resolves.toBe(true);

    const publicUser = await db.User.findOne({ where: { id: user.id } });
    expect("password_hash" in publicUser.get({ plain: true })).toBe(false);
    const loginScope = await db.User.scope("withPassword").findOne({
        where: { id: user.id },
    });
    expect(typeof loginScope.password_hash).toBe("string");
});

test("model Template, Photo, dan ImageDeletionJob menolak data invalid", async () => {
    const templateBase = {
        name: "Template Valid",
        slug: "template-valid",
        image_url: "https://ik.imagekit.io/test/bg.jpg",
        image_file_id: "bg_1",
        width: 1000,
        height: 1500,
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
        is_active: true,
    };
    const invalidTemplates = [
        [{ ...templateBase, name: "ab" }, /name/i],
        [{ ...templateBase, name: "x".repeat(61) }, /name/i],
        [{ ...templateBase, image_file_id: "" }, /image_file_id/i],
        [{ ...templateBase, slug: "Upper-Slug" }, /huruf kecil|slug/i],
        [{ ...templateBase, slug: "bad slug" }, /slug/i],
        [
            { ...templateBase, slots: [{ x: 0, y: 0, w: 0, h: 10 }] },
            /slots/i,
        ],
        [
            { ...templateBase, image_url: "http://ik.imagekit.io/test/bg.jpg" },
            /https/i,
        ],
        [{ ...templateBase, width: 0 }, /width/i],
        [{ ...templateBase, height: -1 }, /height/i],
        [{ ...templateBase, slots: "bukan-array" }, /slots/i],
        [{ ...templateBase, slots: [] }, /slots/i],
        [
            {
                ...templateBase,
                slots: Array.from({ length: 7 }, (_, i) => ({
                    x: 0,
                    y: 0,
                    w: 1,
                    h: 1,
                    i,
                })),
            },
            /slots/i,
        ],
        [
            { ...templateBase, slots: [{ x: 0, y: 0, w: 50, h: 50, z: 1 }] },
            /key/i,
        ],
        [
            { ...templateBase, slots: [{ x: 101, y: 0, w: 5, h: 5 }] },
            /0 dan 100/i,
        ],
        [
            { ...templateBase, slots: [{ x: 80, y: 0, w: 30, h: 5 }] },
            /batas kanan/i,
        ],
        [
            {
                ...templateBase,
                slots: [
                    { x: 0, y: 0, w: 60, h: 60 },
                    { x: 30, y: 30, w: 20, h: 20 },
                ],
            },
            /overlap/i,
        ],
        [{ ...templateBase, created_at: "not-a-date" }, /created_at/i],
    ];
    for (const [attrs, pattern] of invalidTemplates) {
        await expectInvalidModel(db.Template.build(attrs), pattern);
    }

    const now = new Date();
    const photoBase = {
        user_id: 1,
        template_id: 1,
        template_name: "Template Valid",
        template_slug: "template-valid",
        file_name: "user_template-valid_2026-01-01-00-00-00.jpg",
        image_file_id: "file_1",
        image_url: "https://ik.imagekit.io/test/f.jpg",
        width: 1000,
        height: 1500,
        file_size_bytes: 1000,
        created_at: now,
        expires_at: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    };
    const invalidPhotos = [
        [{ ...photoBase, template_name: "ab" }, /template_name/i],
        [{ ...photoBase, template_slug: "Bad Slug" }, /template_slug/i],
        [{ ...photoBase, file_name: "photo.png" }, /file_name/i],
        [{ ...photoBase, image_file_id: "" }, /image_file_id/i],
        [{ ...photoBase, image_url: "ftp://example.com/a.jpg" }, /image_url/i],
        [{ ...photoBase, width: 0 }, /width/i],
        [{ ...photoBase, height: 0 }, /height/i],
        [{ ...photoBase, file_size_bytes: 0 }, /file_size_bytes/i],
        [
            {
                ...photoBase,
                expires_at: new Date(now.getTime() + 29 * 24 * 60 * 60 * 1000),
            },
            /30 hari/i,
        ],
        [{ ...photoBase, created_at: "not-a-date" }, /created_at/i],
    ];
    for (const [attrs, pattern] of invalidPhotos) {
        await expectInvalidModel(db.Photo.build(attrs), pattern);
    }

    const jobBase = {
        file_id: "file_job",
        attempts: 0,
        next_attempt_at: now,
        last_error: null,
        created_at: now,
    };
    const invalidJobs = [
        [{ ...jobBase, file_id: "" }, /file_id/i],
        [{ ...jobBase, attempts: -1 }, /attempts/i],
        [{ ...jobBase, last_error: "x".repeat(501) }, /last_error/i],
        [{ ...jobBase, created_at: "not-a-date" }, /created_at/i],
    ];
    for (const [attrs, pattern] of invalidJobs) {
        await expectInvalidModel(db.ImageDeletionJob.build(attrs), pattern);
    }
});

test("constraint database menolak data invalid dan FK RESTRICT", async () => {
    const user = await createUser();
    const template = await db.Template.create({
        name: "Template Satu",
        slug: "template-satu",
        image_url: "https://ik.imagekit.io/test/bg.jpg",
        image_file_id: `bg_${randomUUID()}`,
        width: 1000,
        height: 1500,
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
        is_active: true,
    });
    const now = new Date();
    const photo = await db.Photo.create({
        user_id: user.id,
        template_id: template.id,
        template_name: template.name,
        template_slug: template.slug,
        file_name: `photo_${randomUUID()}.jpg`,
        image_file_id: `file_${randomUUID()}`,
        image_url: "https://ik.imagekit.io/test/p.jpg",
        width: 1000,
        height: 1500,
        file_size_bytes: 100,
        created_at: now,
        expires_at: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    });

    const userAttrs = {
        username: "otheruser",
        email: "other@example.com",
        password_hash: VALID_HASH,
        role: "user",
        storage_key: randomUUID(),
        created_at: now,
        updated_at: now,
    };
    await expectDbRejects(
        db.User.create(
            { ...userAttrs, username: user.username },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.User.create(
            { ...userAttrs, email: user.email },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.User.create(
            { ...userAttrs, storage_key: user.storage_key },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.User.create(
            { ...userAttrs, role: "superuser", storage_key: randomUUID() },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.User.create(
            { ...userAttrs, username: "BadName", storage_key: randomUUID() },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.User.create(
            {
                ...userAttrs,
                username: `bademail${Date.now()}`,
                email: "Bad@Example.com",
                storage_key: randomUUID(),
            },
            { validate: false },
        ),
        "23514",
    );

    const templateAttrs = {
        name: "Template Lain",
        slug: "template-lain",
        image_url: "https://ik.imagekit.io/test/x.jpg",
        image_file_id: `bg_${randomUUID()}`,
        width: 1000,
        height: 1500,
        slots: [{ x: 0, y: 0, w: 50, h: 50 }],
        is_active: true,
    };
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                name: template.name.toUpperCase(),
                slug: `slug-${randomUUID()}`,
            },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                slug: template.slug,
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                width: 0,
                slug: `slug-${randomUUID()}`,
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                image_file_id: template.image_file_id,
                slug: `slug-${randomUUID()}`,
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                slug: "bad_slug",
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                slots: [],
                slug: `slug-${randomUUID()}`,
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Template.create(
            {
                ...templateAttrs,
                height: 0,
                slug: `slug-${randomUUID()}`,
                name: `Nama ${randomUUID()}`,
            },
            { validate: false },
        ),
        "23514",
    );

    const photoAttrs = {
        user_id: user.id,
        template_id: template.id,
        template_name: template.name,
        template_slug: template.slug,
        file_name: `photo_${randomUUID()}.jpg`,
        image_file_id: `file_${randomUUID()}`,
        image_url: "https://ik.imagekit.io/test/p.jpg",
        width: 1000,
        height: 1500,
        file_size_bytes: 100,
        created_at: now,
        expires_at: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    };
    await expectDbRejects(
        db.Photo.create({ ...photoAttrs, width: 0 }, { validate: false }),
        "23514",
    );
    await expectDbRejects(
        db.Photo.create({ ...photoAttrs, height: 0 }, { validate: false }),
        "23514",
    );
    await expectDbRejects(
        db.Photo.create(
            { ...photoAttrs, file_size_bytes: 0 },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Photo.create(
            { ...photoAttrs, template_slug: "Bad Slug" },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Photo.create(
            {
                ...photoAttrs,
                image_file_id: photo.image_file_id,
                file_name: `photo_${randomUUID()}.jpg`,
            },
            { validate: false },
        ),
        "23505",
    );
    await expectDbRejects(
        db.Photo.create(
            { ...photoAttrs, expires_at: now },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.Photo.create(
            { ...photoAttrs, file_name: photo.file_name },
            { validate: false },
        ),
        "23505",
    );
    await expect(
        db.User.destroy({ where: { id: user.id } }),
    ).rejects.toBeDefined();
    await db.Template.destroy({ where: { id: template.id } });
    expect(await db.Template.findByPk(template.id)).toBeNull();
    const photoAfterTemplateDelete = await db.Photo.findByPk(photo.id);
    expect(photoAfterTemplateDelete).toBeTruthy();
    expect(photoAfterTemplateDelete.template_id).toBeNull();
    expect(photoAfterTemplateDelete.template_name).toBe(template.name);
    expect(photoAfterTemplateDelete.template_slug).toBe(template.slug);

    const jobAttrs = {
        file_id: `job_${randomUUID()}`,
        attempts: 0,
        next_attempt_at: now,
        created_at: now,
    };
    await db.ImageDeletionJob.create(jobAttrs, { validate: false });
    await expectDbRejects(
        db.ImageDeletionJob.create({ ...jobAttrs }, { validate: false }),
        "23505",
    );
    await expectDbRejects(
        db.ImageDeletionJob.create(
            { ...jobAttrs, file_id: `job_${randomUUID()}`, attempts: -1 },
            { validate: false },
        ),
        "23514",
    );
    await expectDbRejects(
        db.ImageDeletionJob.create(
            {
                ...jobAttrs,
                file_id: `job_${randomUUID()}`,
                last_error: "x".repeat(501),
            },
            { validate: false },
        ),
        "22001",
    );
});
