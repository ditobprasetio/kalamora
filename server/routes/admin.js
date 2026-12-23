"use strict";

const express = require("express");
const { createAdminController } = require("../controllers/admin");
const { templateUpload } = require("../middlewares/upload");

function createAdminRouter({
    db,
    env,
    imagekit,
    worker,
    logger = console,
    uploadRateLimiter = (req, res, next) => next(),
}) {
    const router = express.Router();
    const controller = createAdminController({
        db,
        env,
        imagekit,
        worker,
        logger,
    });

    router.get("/templates", controller.listTemplates);
    router.post(
        "/templates",
        uploadRateLimiter,
        templateUpload,
        controller.createTemplate,
    );
    router.patch("/templates/:id", controller.updateTemplate);
    router.delete("/templates/:id", controller.deleteTemplate);
    router.put(
        "/templates/:id/image",
        uploadRateLimiter,
        templateUpload,
        controller.replaceTemplateImage,
    );
    router.get("/users", controller.listUsers);
    router.get("/photos", controller.listPhotos);

    return router;
}

module.exports = { createAdminRouter };
