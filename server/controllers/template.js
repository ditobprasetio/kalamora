"use strict";

const { parsePagination } = require("../validators/common");
const { serializeTemplate, paginationMeta } = require("../helpers/serializers");

function createTemplateController({ db }) {
    return {
        async list(req, res) {
            const { page, limit } = parsePagination(req.query);
            const { rows, count } = await db.Template.findAndCountAll({
                where: { is_active: true },
                order: [
                    ["name", "ASC"],
                    ["id", "ASC"],
                ],
                limit,
                offset: (page - 1) * limit,
            });
            res.json({
                data: rows.map(serializeTemplate),
                meta: paginationMeta({ page, limit, total: count }),
            });
        },
    };
}

module.exports = { createTemplateController };
