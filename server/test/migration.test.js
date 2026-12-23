"use strict";

const { QueryTypes } = require("sequelize");
const {
    db,
    ensureSchema,
    resetDb,
    closeTestDatabase,
    createUser,
    createTemplateDirect,
    createPhotoDirect,
} = require("./helpers");
const migration = require("../migrations/20261219000001-create-core-tables");
const nullableMigration = require("../migrations/20261222000001-alter-photos-template-id-set-null");
const clientRequestMigration = require("../migrations/20261223000001-add-photos-client-request-id");

const CORE_TABLES = ["users", "templates", "photos", "image_deletion_jobs"];

function normalizeTables(rows) {
    return rows.map((row) => {
        const name = typeof row === "string" ? row : row.tableName || row.name;
        return String(name).toLowerCase();
    });
}

beforeAll(async () => {
    await ensureSchema();
});

afterAll(async () => {
    await closeTestDatabase();
});

test("migration down menghapus semua tabel dan up membuatnya kembali", async () => {
    const queryInterface = db.sequelize.getQueryInterface();
    try {
        await migration.down(queryInterface);
        const afterDown = normalizeTables(
            await queryInterface.showAllTables(),
        );
        for (const table of CORE_TABLES) {
            expect(afterDown).not.toContain(table);
        }
    } finally {
        await migration.up(queryInterface);
        await ensureSchema();
    }

    const afterUp = normalizeTables(await queryInterface.showAllTables());
    for (const table of CORE_TABLES) {
        expect(afterUp).toContain(table);
    }
});

test("migration photos.template_id nullable dan FK ON DELETE SET NULL bekerja", async () => {
    const queryInterface = db.sequelize.getQueryInterface();
    await nullableMigration.up(queryInterface, db.Sequelize);

    const [column] = await db.sequelize.query(
        `SELECT is_nullable
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'photos'
           AND column_name = 'template_id'`,
        { type: QueryTypes.SELECT },
    );
    expect(column.is_nullable).toBe("YES");

    await resetDb();
    const user = await createUser();
    const template = await createTemplateDirect();
    const photo = await createPhotoDirect(user, template);

    await db.sequelize.query("DELETE FROM templates WHERE id = :id", {
        replacements: { id: template.id },
    });

    expect(await db.Template.findByPk(template.id)).toBeNull();
    const photoRow = await db.Photo.findByPk(photo.id);
    expect(photoRow).toBeTruthy();
    expect(photoRow.template_id).toBeNull();
    expect(photoRow.template_name).toBe(template.name);
});

test("migration photos.client_request_id nullable, unik per user, dan down valid", async () => {
    const queryInterface = db.sequelize.getQueryInterface();
    await clientRequestMigration.up(queryInterface, db.Sequelize);

    const [column] = await db.sequelize.query(
        `SELECT is_nullable, character_maximum_length
         FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'photos'
           AND column_name = 'client_request_id'`,
        { type: QueryTypes.SELECT },
    );
    expect(column.is_nullable).toBe("YES");
    expect(column.character_maximum_length).toBe(64);

    const [index] = await db.sequelize.query(
        `SELECT indexdef FROM pg_indexes
         WHERE schemaname = 'public'
           AND tablename = 'photos'
           AND indexname = 'photos_user_client_request_idx'`,
        { type: QueryTypes.SELECT },
    );
    expect(index.indexdef).toMatch(/UNIQUE INDEX/);
    expect(index.indexdef).toMatch(/\(user_id, client_request_id\)/);

    await resetDb();
    const user = await createUser();
    const otherUser = await createUser({
        username: "otheruser",
        email: "otheruser@example.com",
    });
    const template = await createTemplateDirect();
    const clientRequestId = "migration_req_12345";

    const first = await createPhotoDirect(user, template, {
        client_request_id: clientRequestId,
    });
    const other = await createPhotoDirect(otherUser, template, {
        client_request_id: clientRequestId,
    });
    expect(first.id).not.toBe(other.id);

    await expect(
        createPhotoDirect(user, template, {
            client_request_id: clientRequestId,
        }),
    ).rejects.toMatchObject({ name: "SequelizeUniqueConstraintError" });

    await clientRequestMigration.down(queryInterface, db.Sequelize);
    const [afterDown] = await db.sequelize.query(
        `SELECT 1 FROM information_schema.columns
         WHERE table_schema = 'public'
           AND table_name = 'photos'
           AND column_name = 'client_request_id'`,
        { type: QueryTypes.SELECT },
    );
    expect(afterDown).toBeUndefined();
    const [indexAfterDown] = await db.sequelize.query(
        `SELECT 1 FROM pg_indexes
         WHERE schemaname = 'public'
           AND tablename = 'photos'
           AND indexname = 'photos_user_client_request_idx'`,
        { type: QueryTypes.SELECT },
    );
    expect(indexAfterDown).toBeUndefined();

    await clientRequestMigration.up(queryInterface, db.Sequelize);
});
