"use strict";

const express = require("express");
const { createTemplateController } = require("../controllers/template");

function createTemplatesRouter({ db }) {
    const router = express.Router();
    const controller = createTemplateController({ db });

    router.get("/", controller.list);

    return router;
}

module.exports = { createTemplatesRouter };
