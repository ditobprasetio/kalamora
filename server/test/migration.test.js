"use strict";

const { db, ensureSchema, closeTestDatabase } = require("./helpers");
const migration = require("../migrations/20261219000001-create-core-tables");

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
