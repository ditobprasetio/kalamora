"use strict";

const bcrypt = require("bcryptjs");

const DUMMY_PASSWORD_HASH =
    "$2b$12$bl1CzBwPAjgorAfASXBqweu1WLv8Sbm.cZ.LLHjwWjiTxCMUvwYnO";

function hash(value, rounds = 12) {
    return bcrypt.hash(value, rounds);
}

function hashSync(value, rounds = 12) {
    return bcrypt.hashSync(value, rounds);
}

function compare(value, hashed) {
    return bcrypt.compare(value, hashed);
}

module.exports = { hash, hashSync, compare, DUMMY_PASSWORD_HASH };
