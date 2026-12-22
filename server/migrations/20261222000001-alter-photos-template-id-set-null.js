"use strict";

module.exports = {
    async up(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });
            await q(
                `ALTER TABLE photos DROP CONSTRAINT IF EXISTS photos_template_id_fkey`,
            );
            await q(
                `ALTER TABLE photos ALTER COLUMN template_id DROP NOT NULL`,
            );
            await q(`
                ALTER TABLE photos
                ADD CONSTRAINT photos_template_id_fkey
                FOREIGN KEY (template_id) REFERENCES templates(id)
                ON DELETE SET NULL
            `);
        });
    },

    async down(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });
            const [rows] = await q(
                `SELECT COUNT(*)::int AS count FROM photos WHERE template_id IS NULL`,
            );
            if (rows[0].count > 0) {
                throw new Error(
                    "Tidak bisa rollback: masih ada photos dengan template_id NULL. " +
                        "Pulihkan template_id sebelum menjalankan down.",
                );
            }
            await q(
                `ALTER TABLE photos DROP CONSTRAINT IF EXISTS photos_template_id_fkey`,
            );
            await q(
                `ALTER TABLE photos ALTER COLUMN template_id SET NOT NULL`,
            );
            await q(`
                ALTER TABLE photos
                ADD CONSTRAINT photos_template_id_fkey
                FOREIGN KEY (template_id) REFERENCES templates(id)
                ON DELETE RESTRICT
            `);
        });
    },
};
