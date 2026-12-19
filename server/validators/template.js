"use strict";

const { z } = require("zod");
const { slotsValidationError, slugify } = require("../helpers/constants");
const { issue } = require("./common");

const slotItemSchema = z
    .object({
        x: z.number().finite(),
        y: z.number().finite(),
        w: z.number().finite(),
        h: z.number().finite(),
    })
    .strict()
    .superRefine((slot, ctx) => {
        for (const key of ["x", "y", "w", "h"]) {
            if (slot[key] < 0 || slot[key] > 100) {
                issue(ctx, `slots.${key} harus di antara 0 dan 100`, [key]);
            }
        }
        if (!(slot.w > 0)) issue(ctx, "slots.w harus lebih dari 0", ["w"]);
        if (!(slot.h > 0)) issue(ctx, "slots.h harus lebih dari 0", ["h"]);
        if (slot.x + slot.w > 100) issue(ctx, "slot keluar batas kanan", ["x"]);
        if (slot.y + slot.h > 100) issue(ctx, "slot keluar batas bawah", ["y"]);
    });

const slotsSchema = z
    .array(slotItemSchema)
    .min(1, "slots harus berisi 1 sampai 6 item")
    .max(6, "slots harus berisi 1 sampai 6 item")
    .superRefine((slots, ctx) => {
        const error = slotsValidationError(slots);
        if (error) issue(ctx, error);
    });

const templateNameSchema = z
    .string()
    .transform((value) => value.trim())
    .pipe(
        z
            .string()
            .min(3, "name harus 3 sampai 60 karakter")
            .max(60, "name harus 3 sampai 60 karakter"),
    );

function parseSlotsJsonField(value, ctx) {
    if (typeof value !== "string" || value.trim() === "") {
        issue(ctx, "slots wajib diisi");
        return z.NEVER;
    }
    let parsed;
    try {
        parsed = JSON.parse(value);
    } catch {
        issue(ctx, "slots harus JSON array yang valid");
        return z.NEVER;
    }
    const result = slotsSchema.safeParse(parsed);
    if (!result.success) {
        for (const slotIssue of result.error.issues) {
            ctx.addIssue({
                code: "custom",
                message: slotIssue.message,
                path: ["slots", ...slotIssue.path],
            });
        }
        return z.NEVER;
    }
    return result.data;
}

const createTemplateFieldsSchema = z
    .object({
        name: templateNameSchema,
        slots: z.any().transform(parseSlotsJsonField),
    })
    .strict();

const patchTemplateSchema = z
    .object({
        name: templateNameSchema.optional(),
        slots: slotsSchema.optional(),
        isActive: z.boolean().optional(),
    })
    .strict()
    .superRefine((value, ctx) => {
        if (Object.keys(value).length === 0) {
            issue(ctx, "Minimal satu field harus diisi");
        }
    });

function generateSlugOrThrow(name) {
    const slug = slugify(name);
    if (!slug) {
        const err = new Error(
            "name tidak dapat diubah menjadi slug yang valid",
        );
        err.code = "INVALID_SLUG";
        throw err;
    }
    return slug;
}

module.exports = {
    slotsSchema,
    createTemplateFieldsSchema,
    patchTemplateSchema,
    generateSlugOrThrow,
};
