import type { RequestHandler } from 'express';
import multer from 'multer';
import { invalidFields } from './validate.js';

export const MAX_PHOTOS = 10;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: MAX_PHOTOS, fileSize: MAX_PHOTO_BYTES, fields: 20, fieldSize: 100 * 1024 },
}).array('photos');

const messages: Partial<Record<multer.ErrorCode, string>> = {
  LIMIT_FILE_COUNT: `Add no more than ${MAX_PHOTOS} photos`,
  LIMIT_FILE_SIZE: 'Each photo must be 5 MB or smaller',
  LIMIT_UNEXPECTED_FILE: 'Send files in the "photos" field only',
};

/** Reads a multipart form, keeping its photos in memory until they have been checked. */
export const uploadPhotos: RequestHandler = (req, res, next) => {
  upload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      next(invalidFields({ photos: [messages[err.code] ?? 'The form could not be read'] }));
    } else {
      next(err);
    }
  });
};
