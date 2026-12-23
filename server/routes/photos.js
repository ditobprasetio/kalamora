"use strict";

const express = require("express");
const { createPhotoController } = require("../controllers/photo");
const { photoUpload } = require("../middlewares/upload");

function createPhotosRouter({
    db,
    env,
    imagekit,
    worker,
    logger = console,
    uploadRateLimiter = (req, res, next) => next(),
}) {
    const router = express.Router();
    const controller = createPhotoController({
        db,
        env,
        imagekit,
        worker,
        logger,
    });

    router.get("/", controller.list);
    router.post("/", uploadRateLimiter, photoUpload, controller.create);
    router.delete("/:id", controller.remove);

    return router;
}

module.exports = { createPhotosRouter };
