"use strict";

const { z } = require("zod");

const photoUploadFieldsSchema = z
    .object({
        templateId: z
            .string()
            .regex(/^[1-9]\d*$/, "templateId harus integer positif")
            .transform((value) => Number(value))
            .refine(
                (value) => Number.isSafeInteger(value),
                "templateId tidak valid",
            ),
    })
    .strict();

module.exports = { photoUploadFieldsSchema };
