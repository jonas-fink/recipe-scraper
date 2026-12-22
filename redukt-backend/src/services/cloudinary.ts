import { v2 as cloudinary } from 'cloudinary';

// Lazy: process.env ist beim ESM-Import noch nicht validiert (validateEnv läuft in server.ts).
let configured = false;
export const getCloudinary = () => {
    if (!configured) {
        cloudinary.config({
            cloud_name: process.env.CLOUDINARY_NAME,
            api_key: process.env.CLOUDINARY_KEY,
            api_secret: process.env.CLOUDINARY_SECRET,
        });
        configured = true;
    }
    return cloudinary;
};

/**
 * Extract the Cloudinary public_id from a stored secure_url — only for our own
 * cloud and only inside the given user's folder. Returns null otherwise.
 * assumes plain upload URLs (no transformation segments) — that's all
 * we ever generate in fileUploadHandler.
 */
export const publicIdFromUrl = (
    url: string,
    cloudName: string,
    userId: string,
): string | null => {
    const prefix = `https://res.cloudinary.com/${cloudName}/image/upload/`;
    if (!url.startsWith(prefix)) return null;
    const publicId = url
        .slice(prefix.length)
        .replace(/^v\d+\//, '') // drop version segment
        .replace(/\.[^./]+$/, ''); // drop file extension
    return publicId.startsWith(`recipes/user_${userId}/`) ? publicId : null;
};

/** Delete the user's own Cloudinary asset behind a stored imageUrl, if any. */
export const deleteImageByUrl = async (
    url: string | null | undefined,
    userId: string,
) => {
    if (!url) return;
    const publicId = publicIdFromUrl(
        url,
        process.env.CLOUDINARY_NAME ?? '',
        userId,
    );
    if (publicId) await getCloudinary().uploader.destroy(publicId);
};
