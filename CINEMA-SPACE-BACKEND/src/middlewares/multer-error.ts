import { Request, Response, NextFunction } from "express";

export const handleMulterError = (err: any, req: Request, res: Response, next: NextFunction) => {
    if (err) {
        console.error('Multer error:', err);
        return res.status(400).json({
            success: false,
            message: err.message || 'Error uploading file',
            error: err.code || 'UPLOAD_ERROR'
        });
    }
    next();
};