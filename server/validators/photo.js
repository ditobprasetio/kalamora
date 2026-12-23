"use strict";

const { z } = require("zod");
const { paginationQuerySchema } = require("./common");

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
        clientRequestId: z
            .string()
            .regex(
                /^[A-Za-z0-9_-]{8,64}$/,
                "clientRequestId harus 8-64 karakter dan hanya berisi huruf, angka, _, atau -",
            )
            .optional(),
    })
    .strict();

const adminPhotosQuerySchema = paginationQuerySchema
    .extend({
        userId: z.preprocess(
            (value) => (value === "" ? undefined : value),
            z
                .string()
                .regex(/^[1-9]\d*$/, "userId harus integer positif")
                .transform((value) => Number(value))
                .refine(
                    (value) => Number.isSafeInteger(value),
                    "userId tidak valid",
                )
                .optional(),
        ),
    })
    .strict();

module.exports = { photoUploadFieldsSchema, adminPhotosQuerySchema };
