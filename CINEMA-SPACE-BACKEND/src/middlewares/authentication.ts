/**
 * @fileoverview Authentication middleware for JWT token verification
 * @module AuthenticationMiddleware
 * @requires express
 * @requires jsonwebtoken
 * @requires ../models/user-model
 * @author 2D3J Web Development
 */

import { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { UserDocument } from '../models/user-model';

dotenv.config();

/**
 * Extends Express Request interface to include user property
 * @interface Request
 * @property {string | jwt.JwtPayload} user - Decoded JWT payload
 */
declare global {
    namespace Express {
        interface Request {
            user?: string | jwt.JwtPayload;
        }
    }
}

/**
 * Retrieves the JWT secret from environment variables
 * @function getJWTSecret
 * @private
 * @returns {string} The JWT secret key
 * @throws {Error} If JWT_SECRET is not defined in environment variables
 */
function getJWTSecret(): string {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error('JWT_SECRET is not defined in environment variables. Please add it to your .env file.');
    }
    return secret;
}

/**
 * Generates a JWT token for a user
 * @function generateToken
 * @param {UserDocument} user - The user document to generate token for
 * @returns {string} JWT token
 * @throws {Error} If token generation fails
 * @example
 * const token = generateToken(userDocument);
 */
export function generateToken(user: UserDocument): string {
    try {
        const secret = getJWTSecret();
        
        return jwt.sign(
            { 
                id: user._id, 
                email: user.email,
            },
            secret,
            { expiresIn: '1h' }
        );
    } catch (error) {
        throw new Error(`Failed to generate token: ${error}`);
    }
}

/**
 * Middleware to verify JWT tokens in request headers
 * @function verifyToken
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {NextFunction} next - Express next middleware function
 * @returns {void}
 * @throws {jwt.TokenExpiredError} If token has expired
 * @throws {jwt.JsonWebTokenError} If token is invalid
 */
export function verifyToken(req: Request, res: Response, next: NextFunction): void {
    const authHeader = req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    
    if (!token) {
        res.status(401).json({ 
            success: false,
            message: 'Token requerido.' 
        });
        return;
    }

    try {
        const secret = getJWTSecret();
        const dataToken = jwt.verify(token, secret);
        req.user = dataToken;
        next();
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
            res.status(401).json({ 
                success: false,
                message: 'Token expirado. Por favor inicia sesión nuevamente.' 
            });
        } else if (error instanceof jwt.JsonWebTokenError) {
            res.status(401).json({ 
                success: false,
                message: 'Token inválido.' 
            });
        } else {
            res.status(500).json({ 
                success: false,
                message: 'Error interno del servidor al verificar el token.' 
            });
        }
    }
}

