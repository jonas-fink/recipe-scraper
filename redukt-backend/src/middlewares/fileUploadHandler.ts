import type { RequestHandler } from 'express';
import formidable from 'formidable';

// Nur MIME-Vorfilter (Client-Angabe); maßgeblich prüft Cloudinary per allowed_formats.
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

/** Parst multipart, lädt NICHT hoch. Temp-Pfad landet in res.locals.uploadPath. */
const fileUploadHandler: RequestHandler = (req, res, next) => {
    const form = formidable({
        multiples: false,
        maxFiles: 1,
        maxFileSize: 5 * 1024 * 1024,
        filter: ({ mimetype }) => ALLOWED_MIME.includes(mimetype ?? ''),
    });

    form.parse(req, (err, _fields, files) => {
        if (err) {
            const tooBig = /maxFileSize/i.test(err.message);
            next(
                new Error(
                    tooBig ? 'Bild zu groß (max. 5 MB)' : 'Ungültiger Upload',
                    { cause: { status: tooBig ? 413 : 400 } },
                ),
            );
            return;
        }
        const file = files.image;
        res.locals.uploadPath = (Array.isArray(file) ? file[0] : file)
            ?.filepath;
        next();
    });
};

export default fileUploadHandler;
