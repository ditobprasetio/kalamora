"use strict";

const { randomUUID } = require("node:crypto");
const { QueryTypes } = require("sequelize");
const request = require("supertest");

process.env.NODE_ENV = "test";

const db = require("../models");
const { loadEnv } = require("../validators/env");
const { createApp } = require("../app");
const { RetentionWorker } = require("../worker");
const { enqueueDeletionJob } = require("../helpers/deletionJobs");
const bcrypt = require("../helpers/bcrypt");

const TEST_ENV = loadEnv({
    NODE_ENV: "test",
    PORT: "3000",
    DATABASE_URL:
        process.env.DATABASE_URL ||
        "postgres://postgres:postgres@127.0.0.1:5432/kalamora_test",
    CORS_ORIGIN: "http://allowed.test,http://second.test",
    JWT_SECRET: "test-jwt-secret-0123456789abcdefghijklmnopqrstuvwxyz",
    JWT_EXPIRES_IN: "7d",
    IMAGEKIT_URL_ENDPOINT: "https://ik.imagekit.io/test",
    IMAGEKIT_PUBLIC_KEY: "test-public-key",
    IMAGEKIT_PRIVATE_KEY: "test-private-key",
    IMAGEKIT_TEMPLATE_FOLDER: "/kalamora/templates",
    IMAGEKIT_PHOTO_FOLDER: "/kalamora/photos",
});

const DAY_MS = 24 * 60 * 60 * 1000;
const STRONG_PASSWORD = "StrongPass!1";
const VALID_HASH = bcrypt.hashSync(STRONG_PASSWORD, 4);
const VALID_JPEG = Buffer.from([
    0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_PNG = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x00,
]);

function createFakeImageKit() {
    let uploadSeq = 0;
    const state = {
        uploads: [],
        deleteCalls: [],
        deleted: [],
        nextUpload: null,
        uploadError: null,
        deleteErrors: [],
    };

    function reset() {
        state.uploads.length = 0;
        state.deleteCalls.length = 0;
        state.deleted.length = 0;
        state.nextUpload = null;
        state.uploadError = null;
        state.deleteErrors.length = 0;
    }

    return {
        state,
        reset,
        async upload(params) {
            if (state.uploadError) {
                state.uploads.push(params);
                throw state.uploadError;
            }
            uploadSeq += 1;
            const override = state.nextUpload || {};
            const result = {
                fileId: override.fileId ?? `fake_file_${uploadSeq}`,
                url:
                    override.url ??
                    `https://ik.imagekit.io/test/${params.fileName}`,
                width: override.width ?? 1000,
                height: override.height ?? 1500,
            };
            state.uploads.push({ ...params, ...result });
            return result;
        },
        async delete(fileId) {
            state.deleteCalls.push(fileId);
            const nextError = state.deleteErrors.shift();
            if (nextError) throw nextError;
            state.deleted.push(fileId);
        },
    };
}

const fakeImageKit = createFakeImageKit();

const workerStub = {
    maybeTriggerLazy() {},
    kickJobs() {
        return Promise.resolve();
    },
};

const silentLogger = { error() {} };

const app = createApp({
    db,
    env: TEST_ENV,
    imagekit: fakeImageKit,
    worker: workerStub,
    logger: silentLogger,
});

async function ensureSchema() {
    const [row] = await db.sequelize.query(
        "SELECT to_regclass('public.users') AS table_name",
        { type: QueryTypes.SELECT },
    );
    if (!row.table_name) {
        const migration = require("../migrations/20261219000001-create-core-tables");
        await migration.up(db.sequelize.getQueryInterface(), db.Sequelize);
    }

    const [column] = await db.sequelize.query(
        `SELECT is_nullable
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'photos'
           AND column_name = 'template_id'`,
        { type: QueryTypes.SELECT },
    );
    const [fk] = await db.sequelize.query(
        `SELECT c.confdeltype
         FROM pg_constraint c
         JOIN pg_class t ON t.oid = c.conrelid
         WHERE t.relname = 'photos'
           AND c.conname = 'photos_template_id_fkey'`,
        { type: QueryTypes.SELECT },
    );
    if (
        (column && column.is_nullable !== "YES")
        || !fk
        || fk.confdeltype !== "n"
    ) {
        const nullableMigration = require("../migrations/20261222000001-alter-photos-template-id-set-null");
        await nullableMigration.up(
            db.sequelize.getQueryInterface(),
            db.Sequelize,
        );
    }

    const [clientCol] = await db.sequelize.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'photos'
           AND column_name = 'client_request_id'`,
        { type: QueryTypes.SELECT },
    );
    const [clientIdx] = await db.sequelize.query(
        `SELECT 1 FROM pg_indexes
         WHERE schemaname = 'public'
           AND tablename = 'photos'
           AND indexname = 'photos_user_client_request_idx'`,
        { type: QueryTypes.SELECT },
    );
    if (!clientCol || !clientIdx) {
        const clientMigration = require("../migrations/20261223000001-add-photos-client-request-id");
        await clientMigration.up(
            db.sequelize.getQueryInterface(),
            db.Sequelize,
        );
    }
}

async function resetDb() {
    const [row] = await db.sequelize.query(
        "SELECT current_database() AS name",
        { type: QueryTypes.SELECT },
    );
    if (!/test/i.test(row.name)) {
        throw new Error(`Menolak reset database non-test: ${row.name}`);
    }
    await db.sequelize.query(
        "TRUNCATE TABLE image_deletion_jobs, photos, templates, users RESTART IDENTITY CASCADE",
    );
}

async function closeTestDatabase() {
    await db.sequelize.close();
}

function createWorker(overrides = {}) {
    return new RetentionWorker({
        db,
        imagekit: fakeImageKit,
        logger: silentLogger,
        ...overrides,
    });
}

async function createUser({
    username = "userone",
    email = "userone@example.com",
    password = STRONG_PASSWORD,
    role = "user",
    storageKey = randomUUID(),
} = {}) {
    return db.User.create({
        username,
        email,
        password,
        role,
        storage_key: storageKey,
    });
}

async function loginAs(username, password = STRONG_PASSWORD) {
    const response = await request(app)
        .post("/api/auth/login")
        .send({ username, password });
    if (response.status !== 200) {
        throw new Error(`login gagal dengan status ${response.status}`);
    }
    return response.body.data.token;
}

async function createTemplateDirect({
    name = "Template Satu",
    slug = "template-satu",
    width = 1000,
    height = 1500,
    slots = [{ x: 0, y: 0, w: 50, h: 50 }],
    isActive = true,
} = {}) {
    return db.Template.create({
        name,
        slug,
        image_url: `https://ik.imagekit.io/test/${slug}.jpg`,
        image_file_id: `template_bg_${randomUUID()}`,
        width,
        height,
        slots,
        is_active: isActive,
    });
}

async function createPhotoDirect(user, template, overrides = {}) {
    const createdAt = overrides.created_at || new Date();
    const expiresAt =
        overrides.expires_at || new Date(createdAt.getTime() + 30 * DAY_MS);
    return db.Photo.create({
        user_id: user.id,
        template_id: template.id,
        template_name: template.name,
        template_slug: template.slug,
        client_request_id: overrides.client_request_id ?? null,
        file_name:
            overrides.file_name ||
            `${user.username}_${template.slug}_${randomUUID()}.jpg`,
        image_file_id: overrides.image_file_id || `file_${randomUUID()}`,
        image_url:
            overrides.image_url ||
            `https://ik.imagekit.io/test/${randomUUID()}.jpg`,
        width: overrides.width ?? template.width,
        height: overrides.height ?? template.height,
        file_size_bytes: overrides.file_size_bytes ?? 1234,
        created_at: createdAt,
        expires_at: expiresAt,
    });
}

async function waitForFreshSecond() {
    const ms = Date.now() % 1000;
    if (ms > 200) {
        await new Promise((resolve) => setTimeout(resolve, 1000 - ms + 20));
    }
}

module.exports = {
    DAY_MS,
    STRONG_PASSWORD,
    VALID_HASH,
    VALID_JPEG,
    VALID_PNG,
    TEST_ENV,
    db,
    app,
    fakeImageKit,
    workerStub,
    silentLogger,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createWorker,
    enqueueDeletionJob,
    createUser,
    loginAs,
    createTemplateDirect,
    createPhotoDirect,
    waitForFreshSecond,
    randomUUID,
    request,
};
