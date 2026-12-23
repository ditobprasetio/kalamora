"use strict";

module.exports = {
    async up(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });

            await q(
                "ALTER TABLE photos ADD COLUMN IF NOT EXISTS client_request_id VARCHAR(64)",
            );
            await q(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conname = 'photos_client_request_id_check'
          ) THEN
            ALTER TABLE photos
              ADD CONSTRAINT photos_client_request_id_check
              CHECK (
                client_request_id IS NULL
                OR client_request_id ~ '^[A-Za-z0-9_-]{8,64}$'
              );
          END IF;
        END
        $$;
      `);
            await q(
                "CREATE UNIQUE INDEX IF NOT EXISTS photos_user_client_request_idx ON photos (user_id, client_request_id)",
            );
        });
    },

    async down(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });

            await q(
                "ALTER TABLE photos DROP CONSTRAINT IF EXISTS photos_client_request_id_check",
            );
            await q(
                "DROP INDEX IF EXISTS photos_user_client_request_idx",
            );
            await q(
                "ALTER TABLE photos DROP COLUMN IF EXISTS client_request_id",
            );
        });
    },
};
