/**
 * @fileoverview Favorite controller handling HTTP requests and business logic for user movie favorites
 * @module FavoriteController
 * @requires express
 * @requires ../../dao/favorite-dao
 * @author 2D3J Web Development
 */

import { Request, Response } from "express";
import { FavoriteDAO } from "../../dao/favorite-dao"
import { MovieDAO } from "../../dao/movie-dao";
import jwt from 'jsonwebtoken';

/**
 * Extends Express Request interface to include JWT user property
 * @description Adds user property to Express Request for JWT authentication
 * @property {string | jwt.JwtPayload} user - JWT payload containing user information (set by verifyToken middleware)
 */
interface AuthenticatedRequest extends Request {
    user?: string | jwt.JwtPayload;
}

const favoriteDAO = new FavoriteDAO()
const movieDAO = new MovieDAO()

/**
 * Favorite controller for handling HTTP requests and business logic
 * @class FavoriteController
 * @description 
 * Manages user movie favorites with comprehensive CRUD operations:
 * - Create new favorite relationships (user + movie)
 * - Retrieve all favorites for authenticated users (JWT required)
 * - Check if specific movie is favorited (JWT required)
 * - Remove movies from favorites
 * 
 * Features:
 * - JWT authentication integration
 * - Duplicate prevention for favorites
 * - Proper error handling with detailed messages
 * - Consistent response format
 * - MongoDB ObjectId handling
 * 
 * @example
 * const controller = new FavoriteController();
 * 
 * // In routes:
 * router.post('/create', controller.createFavorite);
 * router.get('/user-favorites', verifyToken, controller.getAllFavoritesUser);
 * router.get('/:movieID', verifyToken, controller.getFavorite);
 * router.delete('/', controller.removeFavorite);
 */
export class FavoriteController {
    /**
     * Creates a new favorite relationship between user and movie
     * @async
     * @method createFavorite
     * @param {Request} req - Express request object with user_id and movie_id in request body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * @throws {Error} If validation fails or database error occurs
     * 
     * @description
     * Creates a favorite entry after validating:
     * - User and movie IDs are provided in request body
     * - Favorite doesn't already exist (prevents duplicates)
     * - Both user_id and movie_id are required fields
     * 
     * @example
     * Request body:
     * {
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "success creating favorite"
     * }
     * 
     * Error Response (400) - Duplicate:
     * {
     *   "error": "User already have this favorite"
     * }
     * 
     * Error Response (400) - Missing data:
     * {
     *   "error": "Missing userID or movieID on the body of request"
     * }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @security Public endpoint - No authentication required
     * @todo Consider implementing JWT authentication for security
     * @todo Validate that user_id and movie_id exist in their respective collections
     * @note This endpoint currently accepts user_id in request body (potential security issue)
     */
    async createFavorite(req: Request, res: Response): Promise<void> {
        try {
            const { user_id, movie_id } = req.body;
            const favorite = await favoriteDAO.getOneFavorite(user_id, movie_id);

            if (favorite) {
                res.status(400).json({ error: "User already have this favorite" });
                return;
            }

            const favoriteData = req.body;

            if (!user_id || !movie_id) {
                res.status(400).json({ error: "Missing userID or movieID on the body of request" });
                return;
            }

            await favoriteDAO.createFavorite(favoriteData);
            res.status(200).json({
                message: "success creating favorite"
            })
        } catch (error) {
            console.error('Error in createFavorite:', error);
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all favorite movies for the authenticated user
     * @async
     * @method getAllFavoritesUser
     * @param {Request} req - Express request object with JWT token in Authorization header
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Gets user ID from JWT token (set by verifyToken middleware) and returns 
     * all movies favorited by that user. This endpoint requires authentication.
     * 
     * @example
     * Headers:
     * Authorization: Bearer <jwt-token>
     * 
     * Success Response (200):
     * [
     *   {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
     *   },
     *   {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *     "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "movie_id": "64f5a8b4c2d1e9f3a1b2c3d7"
     *   }
     * ]
     * 
     * Error Response (401):
     * {
     *   "success": false,
     *   "message": "Usuario no autenticado."
     * }
     * 
     * @requires verifyToken middleware to populate req.user
     */
    async getAllFavoritesUser(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            // Extract user ID from JWT payload with proper type checking
            let userID: string | undefined;

            if (typeof req.user === 'object' && req.user && 'id' in req.user) {
                userID = (req.user as any).id;
            }

            if (!userID) {
                res.status(401).json({
                    success: false,
                    message: 'Usuario no autenticado.'
                });
                return;
            }

            const favorites = await favoriteDAO.getAllFavoritesUser(userID);

            const moviePromises = favorites.map(favorite => movieDAO.getOneMovie(favorite.movie_id));
            const movies = await Promise.all(moviePromises);
            
            res.status(200).json(movies);
        } catch (error) {
            console.error('Error in getAllFavoritesUser:', error);
            res.status(500).send(error);
        }
    }

    /**
     * Checks if a specific movie is favorited by an authenticated user
     * @async
     * @method getFavorite
     * @param {Request} req - Express request object with JWT token and movieID in URL params
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Verifies if a specific user-movie favorite relationship exists using:
     * - User ID extracted from JWT token (set by verifyToken middleware)
     * - Movie ID from URL parameters
     * Useful for checking favorite status in UI components
     * 
     * @example
     * Headers:
     * Authorization: Bearer <jwt-token>
     * 
     * URL: GET /api/favorites/:movieID
     * Params: { movieID: "64f5a8b4c2d1e9f3a1b2c3d5" }
     * 
     * Success Response (200):
     * {
     *   "message": "success getting favorite"
     * }
     * 
     * Error Response (401):
     * {
     *   "error": "Usuario no autenticado"
     * }
     * 
     * Error Response (400):
     * {
     *   "error": "Falta el id de la película en la ruta"
     * }
     * 
     * Error Response (404):
     * {
     *   "error": "La película no está en favoritos"
     * }
     * 
     * @requires verifyToken middleware to populate req.user with JWT payload
     * @note Uses JWT authentication for user identification
     * @note Movie ID comes from URL parameters, not request body
     */
    async getFavorite(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            // Extract user ID from JWT payload with proper type checking
            let userID: string | undefined;
            
            if (typeof req.user === 'object' && req.user && 'id' in req.user) {
                userID = (req.user as any).id;
            }

            const movieID = req.params.movieID;

            if (!userID) {
                res.status(401).json({ error: 'Usuario no autenticado' });
                return;
            }

            if (!movieID) {
                res.status(400).json({ error: 'Falta el id de la película en la ruta' });
                return;
            }

            const favorite = await favoriteDAO.getOneFavorite(userID, movieID);
            if (!favorite) {
                res.status(404).json({ error: "La película no está en favoritos" });
                return;
            }

            res.status(200).json({ message: "success getting favorite" });
        } catch (error) {
            console.error('Error in getFavorite:', error);
            res.status(500).send(error);
        }
    }

    /**
     * Removes a movie from user's favorites
     * @async
     * @method removeFavorite
     * @param {Request} req - Express request object with user_id and movie_id in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Deletes a favorite relationship after verifying it exists
     * Prevents errors when trying to remove non-existent favorites
     * 
     * @example
     * Request body:
     * {
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "success deleting favorite"
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "favorite doesn't exist"
     * }
     * 
     * @note Consider using JWT authentication instead of requiring user_id in body
     * @note Should return 404 instead of 400 for non-existent favorites
     */
    async removeFavorite(req: Request, res: Response): Promise<void> {
        try {
            const { user_id, movie_id } = req.body;
            const favoriteExists = await favoriteDAO.getOneFavorite(user_id, movie_id);

            if (!favoriteExists) {
                res.status(400).json({ message: "favorite doesn't exist" });
                return;
            }

            await favoriteDAO.deleteOneFavorite(user_id, movie_id);
            res.status(200).json({ message: "success deleting favorite" });
        } catch (error) {
            console.error('Error in removeFavorite:', error);
            res.status(500).send(error);
        }
    }
}
