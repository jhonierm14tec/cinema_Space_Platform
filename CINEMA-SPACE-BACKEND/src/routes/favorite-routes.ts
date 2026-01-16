/**
 * @fileoverview Express routes configuration for Favorite endpoints
 * @module FavoriteRoutes
 * @requires express
 * @requires ../apps/favorite/controller
 * @requires ../middlewares/authentication
 * @author 2D3J Web Development
 */

import express from 'express';
import { FavoriteController } from "../apps/favorite/controller";
import { verifyToken } from '../middlewares/authentication';

const favoriteController = new FavoriteController();
const router = express.Router();

/**
 * @route POST /api/favorites/create
 * @description Create a new favorite relationship between user and movie
 * @access Public
 * @requestBody {Object} Favorite data containing user_id and movie_id
 * @responseBody {Object} Success message confirming favorite creation
 * @returns {200} Favorite created successfully
 * @returns {400} User already has this favorite or missing data
 * @returns {500} Server error
 * 
 * @example
 * Request body:
 * {
 *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
 *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
 * }
 * 
 * @note Should be protected with JWT authentication in production
 */
router.post('/create', favoriteController.createFavorite);

/**
 * @route GET /api/favorites/get/:movieID
 * @description Check if a specific movie is favorited by a user
 * @access Protected - Requires valid JWT token
 * @requestBody {Object} Object containing user_id and movie_id
 * @responseBody {Object} Success or error message about favorite status
 * @returns {200} Favorite exists
 * @returns {400} Favorite not found or missing data
 * @returns {500} Server error
 * 
 * @example
 * Headers:
 * Authorization: Bearer <jwt-token>
 */
router.get('/get/:movieID', verifyToken, favoriteController.getFavorite);

/**
 * @route GET /api/favorites/user-favorites
 * @description Get all favorite movies for the authenticated user
 * @access Protected - Requires valid JWT token
 * @middleware verifyToken - Validates JWT token and populates req.user
 * @responseBody {Array} Array of user's favorite movies
 * @returns {200} User favorites retrieved successfully
 * @returns {401} Invalid or missing JWT token
 * @returns {500} Server error
 * 
 * @example
 * Headers:
 * Authorization: Bearer <jwt-token>
 * 
 * Response:
 * [
 *   {
 *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
 *     "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
 *     "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
 *   }
 * ]
 */
router.get('/user-favorites', verifyToken, favoriteController.getAllFavoritesUser);

/**
 * @route DELETE /api/favorites/
 * @description Remove a movie from user's favorites
 * @access Public
 * @requestBody {Object} Object containing user_id and movie_id
 * @responseBody {Object} Success or error message about favorite deletion
 * @returns {200} Favorite deleted successfully
 * @returns {400} Favorite doesn't exist or missing data
 * @returns {500} Server error
 * 
 * @example
 * Request body:
 * {
 *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
 *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5"
 * }
 * 
 * @note Should be protected with JWT authentication in production
 * @note Consider using DELETE /favorites/:movieId with JWT instead of body data
 */
router.delete('/', favoriteController.removeFavorite);

module.exports = router;