"use strict";

module.exports = {
    async up(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });

            await q(`
        CREATE TABLE users (
          id SERIAL PRIMARY KEY,
          username VARCHAR(30) NOT NULL UNIQUE,
          email VARCHAR(254) NOT NULL UNIQUE,
          password_hash VARCHAR(255) NOT NULL,
          role VARCHAR(10) NOT NULL DEFAULT 'user',
          storage_key UUID NOT NULL UNIQUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT users_username_lower_check CHECK (username = lower(username)),
          CONSTRAINT users_username_regex_check CHECK (username ~ '^[a-z0-9][a-z0-9._-]{1,28}[a-z0-9]$'),
          CONSTRAINT users_email_lower_check CHECK (email = lower(email)),
          CONSTRAINT users_email_regex_check CHECK (email ~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$'),
          CONSTRAINT users_password_hash_check CHECK (password_hash ~ '^[$]2[aby][$][0-9]{2}[$][./A-Za-z0-9]{53}$'),
          CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'))
        )
      `);

            await q(`
        CREATE TABLE templates (
          id SERIAL PRIMARY KEY,
          name VARCHAR(60) NOT NULL,
          slug VARCHAR(80) NOT NULL UNIQUE,
          image_url TEXT NOT NULL,
          image_file_id VARCHAR(255) NOT NULL UNIQUE,
          width INTEGER NOT NULL,
          height INTEGER NOT NULL,
          slots JSONB NOT NULL,
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT templates_slug_lower_check CHECK (slug = lower(slug)),
          CONSTRAINT templates_slug_regex_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
          CONSTRAINT templates_width_check CHECK (width > 0),
          CONSTRAINT templates_height_check CHECK (height > 0),
          CONSTRAINT templates_slots_check CHECK (
            jsonb_typeof(slots) = 'array' AND jsonb_array_length(slots) BETWEEN 1 AND 6
          )
        )
      `);
            await q(
                "CREATE UNIQUE INDEX templates_name_lower_idx ON templates (lower(name))",
            );

            await q(`
        CREATE TABLE photos (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
          template_id INTEGER NOT NULL REFERENCES templates(id) ON DELETE RESTRICT,
          template_name VARCHAR(60) NOT NULL,
          template_slug VARCHAR(80) NOT NULL,
          file_name VARCHAR(255) NOT NULL UNIQUE,
          image_file_id VARCHAR(255) NOT NULL UNIQUE,
          image_url TEXT NOT NULL,
          width INTEGER NOT NULL,
          height INTEGER NOT NULL,
          file_size_bytes INTEGER,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ NOT NULL,
          CONSTRAINT photos_width_check CHECK (width > 0),
          CONSTRAINT photos_height_check CHECK (height > 0),
          CONSTRAINT photos_file_size_check CHECK (file_size_bytes IS NULL OR file_size_bytes > 0),
          CONSTRAINT photos_expires_after_created_check CHECK (expires_at > created_at),
          CONSTRAINT photos_template_slug_check CHECK (template_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
          CONSTRAINT photos_file_name_check CHECK (file_name ~ '^[a-z0-9._-]+[.]jpg$')
        )
      `);
            await q(
                "CREATE INDEX photos_user_created_idx ON photos (user_id, created_at DESC)",
            );
            await q(
                "CREATE INDEX photos_template_id_idx ON photos (template_id)",
            );
            await q(
                "CREATE INDEX photos_expires_at_idx ON photos (expires_at)",
            );

            await q(`
        CREATE TABLE image_deletion_jobs (
          id SERIAL PRIMARY KEY,
          file_id VARCHAR(255) NOT NULL UNIQUE,
          attempts INTEGER NOT NULL DEFAULT 0,
          next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_error VARCHAR(500),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          CONSTRAINT image_deletion_jobs_attempts_check CHECK (attempts >= 0),
          CONSTRAINT image_deletion_jobs_last_error_len_check CHECK (
            last_error IS NULL OR char_length(last_error) <= 500
          )
        )
      `);
            await q(
                "CREATE INDEX image_deletion_jobs_next_attempt_idx ON image_deletion_jobs (next_attempt_at)",
            );
        });
    },

    async down(queryInterface) {
        return queryInterface.sequelize.transaction(async (transaction) => {
            const q = (sql) =>
                queryInterface.sequelize.query(sql, { transaction });
            await q("DROP TABLE IF EXISTS image_deletion_jobs");
            await q("DROP TABLE IF EXISTS photos");
            await q("DROP TABLE IF EXISTS templates");
            await q("DROP TABLE IF EXISTS users");
        });
    },
};
