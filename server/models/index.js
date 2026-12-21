"use strict";

const fs = require("fs");
const path = require("path");
const Sequelize = require("sequelize");
const process = require("process");
const basename = path.basename(__filename);
const env = process.env.NODE_ENV || "development";
const config = require(__dirname + "/../config/config.json")[env];
const db = {};

let sequelize;

function decodeDatabaseSslCa(raw) {
    const value = String(raw || "").trim();
    if (!value) return undefined;
    if (value.includes("-----BEGIN")) return value.replace(/\\n/g, "\n");
    const decoded = Buffer.from(value, "base64").toString("utf8");
    if (decoded.includes("-----BEGIN")) return decoded;
    return value.replace(/\\n/g, "\n");
}

function buildProductionSslOptions() {
    const rejectUnauthorized =
        process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false";
    const ssl = { require: true, rejectUnauthorized };
    const ca = decodeDatabaseSslCa(process.env.DATABASE_SSL_CA);
    if (ca) ssl.ca = ca;
    return { ssl };
}

const productionSsl =
    env === "production" ? buildProductionSslOptions() : undefined;
const dialectOptions = productionSsl || config.dialectOptions || undefined;

if (process.env.DATABASE_URL) {
    sequelize = new Sequelize(process.env.DATABASE_URL, {
        dialect: "postgres",
        logging: false,
        dialectOptions,
    });
} else if (config.use_env_variable) {
    sequelize = new Sequelize(process.env[config.use_env_variable], {
        ...config,
        dialect: "postgres",
        logging: false,
        dialectOptions,
    });
} else {
    sequelize = new Sequelize(
        config.database,
        config.username,
        config.password,
        {
            ...config,
            dialect: "postgres",
            logging: false,
            dialectOptions,
        },
    );
}

fs.readdirSync(__dirname)
    .filter((file) => {
        return (
            file.indexOf(".") !== 0 &&
            file !== basename &&
            file.slice(-3) === ".js" &&
            file.indexOf(".test.js") === -1
        );
    })
    .forEach((file) => {
        const model = require(path.join(__dirname, file))(
            sequelize,
            Sequelize.DataTypes,
        );
        db[model.name] = model;
    });

Object.keys(db).forEach((modelName) => {
    if (db[modelName].associate) {
        db[modelName].associate(db);
    }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
