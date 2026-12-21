"use strict";

function serializeUser(user) {
    return {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.created_at,
    };
}

function serializeTemplate(template) {
    return {
        id: template.id,
        name: template.name,
        slug: template.slug,
        imageUrl: template.image_url,
        width: template.width,
        height: template.height,
        slots: template.slots,
        isActive: template.is_active,
        createdAt: template.created_at,
        updatedAt: template.updated_at,
    };
}

function withDownload(url) {
    try {
        const parsed = new URL(url);
        parsed.searchParams.set("ik-attachment", "true");
        return parsed.toString();
    } catch {
        return url;
    }
}

function serializePhoto(photo, owner) {
    const result = {
        id: photo.id,
        templateId: photo.template_id,
        templateName: photo.template_name,
        templateSlug: photo.template_slug,
        fileName: photo.file_name,
        imageUrl: photo.image_url,
        downloadUrl: withDownload(photo.image_url),
        width: photo.width,
        height: photo.height,
        fileSizeBytes: photo.file_size_bytes,
        createdAt: photo.created_at,
        expiresAt: photo.expires_at,
    };
    if (owner) {
        result.owner = {
            id: owner.id,
            username: owner.username,
            email: owner.email,
        };
    }
    return result;
}

function paginationMeta({ page, limit, total }) {
    return {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    };
}

module.exports = {
    serializeUser,
    serializeTemplate,
    serializePhoto,
    paginationMeta,
};
