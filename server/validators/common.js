"use strict";

const { z } = require("zod");

function issue(ctx, message, path = []) {
    ctx.addIssue({ code: "custom", message, path });
}

const idParamSchema = z
    .object({
        id: z
            .string()
            .regex(/^[1-9]\d*$/, "id harus integer positif")
            .transform((value) => Number(value))
            .refine((value) => Number.isSafeInteger(value), "id tidak valid"),
    })
    .strict();

const paginationQuerySchema = z
    .object({
        page: z.preprocess(
            (value) => (value === undefined || value === "" ? 1 : value),
            z.coerce
                .number()
                .int("page harus integer")
                .min(1, "page minimal 1"),
        ),
        limit: z.preprocess(
            (value) => (value === undefined || value === "" ? 20 : value),
            z.coerce
                .number()
                .int("limit harus integer")
                .min(1, "limit minimal 1")
                .max(100, "limit maksimal 100"),
        ),
    })
    .strict();

function parsePagination(reqQuery) {
    return paginationQuerySchema.parse(reqQuery || {});
}

module.exports = {
    issue,
    idParamSchema,
    paginationQuerySchema,
    parsePagination,
};
