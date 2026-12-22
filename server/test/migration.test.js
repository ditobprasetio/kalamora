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
