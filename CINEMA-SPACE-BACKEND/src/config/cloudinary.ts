import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';
import { Request } from 'express';

dotenv.config();

// Validate required environment variables
if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_SECRET_KEY) {
    throw new Error('Missing required Cloudinary environment variables');
}

// Configure Cloudinary
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_SECRET_KEY,
    secure: true,
});

// Cloudinary Service Object
const CloudinaryService = {
    // Storage configurations
    storages: {
        pfp: new CloudinaryStorage({
            cloudinary: cloudinary,
            params: {
                folder: 'CINEMA_SPACE/PFP',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                use_filename: false,
                overwrite: true,
                transformation: [
                    { width: 600, height: 600, crop: 'fill', gravity: 'face' },
                    { quality: 'auto:good' },
                    { format: 'webp' }
                ],
                public_id: (req: Request, file: Express.Multer.File) => {
                    const userId = req.params.id || req.body.userId || 'user';
                    return `pfp_${userId}_${Date.now()}`;
                },
            } as any,
        }),

        posters: new CloudinaryStorage({
            cloudinary: cloudinary,
            params: {
                folder: 'CINEMA_SPACE/POSTERS',
                allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
                use_filename: false,
                overwrite: true,
                transformation: [
                    { width: 500, height: 750, crop: 'fill' },
                    { quality: 'auto:good' },
                    { format: 'webp' }
                ],
                public_id: (req: Request, file: Express.Multer.File) => {
                    const movieId = req.params.id || req.body.movieId || 'movie';
                    return `poster_${movieId}_${Date.now()}`;
                },
            } as any,
        }),

        films: new CloudinaryStorage({
            cloudinary: cloudinary,
            params: {
                folder: 'CINEMA_SPACE/FILMS',
                allowed_formats: ['mp4'],
                resource_type: 'video' as const,
                use_filename: false,
                overwrite: true,
                eager_async: true,
                public_id: (req: Request, file: Express.Multer.File) => {
                    const movieId = req.params.id || req.body.movieId || 'film';
                    return `film_${movieId}_${Date.now()}`;
                },
            } as any,
        })
    },

    // Global uploader function with configurable parameters
    getUploader(
        type_storage: 'pfp' | 'posters' | 'films',
        maxSize: number,
        allowedMimeTypes: string[] | string
    ) {
        return multer({
            storage: this.storages[type_storage],
            limits: { fileSize: maxSize },
            fileFilter: (req, file, cb) => {
                const isAllowed = Array.isArray(allowedMimeTypes)
                    ? allowedMimeTypes.some(mime => file.mimetype === mime || file.mimetype.startsWith(mime))
                    : file.mimetype.startsWith(allowedMimeTypes);
                
                cb(null, isAllowed);
            }
        });
    },

    // Get multer middleware for avatar uploads
    getAvatarUploader() {
        return this.getUploader('pfp', 5 * 1024 * 1024, 'image/');
    },

    // Get multer middleware for poster uploads
    getPosterUploader() {
        return this.getUploader('posters', 10 * 1024 * 1024, 'image/');
    },

    // Get multer middleware for film uploads
    getFilmUploader() {
        return this.getUploader('films', 500 * 1024 * 1024, 'video/mp4');
    },

    // Direct upload image method
    async uploadImage(imagePath: string): Promise<UploadApiResponse> {
        try {
            const result = await cloudinary.uploader.upload(imagePath);
            return result;
        } catch (error) {
            console.error('Error uploading image to Cloudinary:', error);
            throw error;
        }
    },

    // Direct upload video method
    async uploadVideo(videoPath: string): Promise<UploadApiResponse> {
        try {
            const result = await cloudinary.uploader.upload(videoPath);
            return result;
        } catch (error) {
            console.error('Error uploading video to Cloudinary:', error);
            throw error;
        }
    },

    // Delete file from Cloudinary
    async deleteFile(publicId: string, resourceType: 'image' | 'video' = 'image'): Promise<any> {
        try {
            const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
            return result;
        } catch (error) {
            console.error('Error deleting from Cloudinary:', error);
            throw error;
        }
    }
};

export default CloudinaryService;
export { cloudinary };