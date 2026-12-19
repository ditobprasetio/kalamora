"use strict";

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env"), quiet: true });

const { loadEnv } = require("./validators/env");

let env;
try {
    env = loadEnv(process.env);
} catch (err) {
    console.error(err.message);
    process.exit(1);
}

const db = require("./models");
const { createImageKitAdapter } = require("./helpers/imagekit");
const { RetentionWorker } = require("./worker");
const { createApp } = require("./app");

const imagekit = createImageKitAdapter(env);
const worker = new RetentionWorker({ db, imagekit });
const app = createApp({ db, env, imagekit, worker });

const server = app.listen(env.PORT, "0.0.0.0", () => {
    worker.start();
    console.log(`Kalamora server listening on 0.0.0.0:${env.PORT}`);
});

function shutdown() {
    worker.stop();
    server.close(() => {
        db.sequelize
            .close()
            .catch(() => {})
            .finally(() => process.exit(0));
    });
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
