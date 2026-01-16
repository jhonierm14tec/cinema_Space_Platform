/**
 * @fileoverview Express routes configuration for movie rating endpoints
 * @module RatingRoutes
 * @requires express
 * @requires ../apps/rating/controller
 * @requires ../middlewares/authentication
 * @author 2D3J Web Development
 */

import express from 'express';
import { RatingController } from '../apps/rating/controller';
import { verifyToken } from '../middlewares/authentication';

const ratingController = new RatingController();
const router = express.Router();

/**
 * @route POST /api/ratings/:movieID
 * @description Create a new rating for a specific movie
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} movieID - Movie's ObjectId in URL parameter
 * @body {number} rate - Rating value (0.0 to 5.0)
 * 
 * @example
 * POST /api/ratings/64f5a8b4c2d1e9f3a1b2c3d5
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * Body: { "rate": 4.5 }
 * 
 * @returns {Object} 200 - Created rating object with user and movie details
 * @returns {Object} 400 - Missing movieID or rating already exists
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @validation
 * - User must be authenticated
 * - MovieID must be valid ObjectId
 * - Rate must be between 0.0 and 5.0
 * - Prevents duplicate ratings per user-movie combination
 */
router.post('/:movieID', verifyToken, ratingController.createRating);

/**
 * @route GET /api/ratings/statistics/:movieID
 * @description Get comprehensive rating statistics for a movie
 * @access Public (no authentication required)
 * 
 * @param {string} movieID - Movie's ObjectId in URL parameter
 * 
 * @example
 * GET /api/ratings/statistics/64f5a8b4c2d1e9f3a1b2c3d5
 * 
 * @returns {Object} 200 - Complete rating statistics including:
 * - totalRatings: Total number of ratings
 * - averageRating: Average rating (0.00-5.00)
 * - starDistribution: Count and percentage for each star level (1-5)
 * @returns {Object} 400 - Missing movieID parameter
 * @returns {Object} 500 - Server error
 */
router.get('/stadistics/:movieID', ratingController.getRatingStatisticsMovie);


/**
 * @route GET /api/ratings/user-rate/:movieID
 * @description Get data of a movie and a user if he had rated that movie, if not just return null
 * @access Private (requires JWT authentication) 
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} movieID - Movie's ObjectId in URL parameter
 * 
 * @example
 * GET /api/ratings/user-rate/64f5a8b4c2d1e9f3a1b2c3d5
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * 
 * @returns {Object} 200 - A mix of certain movie and user data, most importantly, the rating he gave to the movie in URL:
 *-id: ID of the rating
 *-user_id: ID of the current user
 *-movie_id: ID of the movie
 *-user_email: Email of the current user
 *-movie_title: Title of the movie
 *-rate: Rating of the movie given by the user
 *-createdAt: Date in which the rating was given
 *-updatedAt: Date in which the rating was updated
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 404 - Missing movieID parameter
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * 
 * @features
 * - Takes the rating of the user on a certain movie, if he has made one, and
 * displays it on the movie page
 */
router.get('/user-rate/:movieID', verifyToken, ratingController.getUserRating);

/**
 * @route GET /api/ratings/user-stadistics
 * @description Get all ratings made by the authenticated user with enhanced information
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @example
 * GET /api/ratings/user-stadistics
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * 
 * @returns {Array} 200 - Array of user's ratings with enhanced data:
 * - rating: Clean rating document (without Mongoose metadata)
 * - movie: Complete movie information
 * - comments: User's first comment for that movie (if any)
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @features
 * - User rating history across all movies
 * - Enhanced with movie details and first comments
 * - Perfect for user profile pages and activity tracking
 * - Enables personalized movie recommendations
 */
router.get('/user-stadistics', verifyToken, ratingController.getRatingStatisticsUser);

/**
 * @route PUT /api/ratings/:ratingID
 * @description Update an existing rating
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} ratingID - Rating's ObjectId in URL parameter
 * @body {number} [rate] - New rating value (0.0 to 5.0)
 * @body {Object} [otherFields] - Other rating fields to update
 * 
 * @example
 * PUT /api/ratings/64f5a8b4c2d1e9f3a1b2c3d6
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * Body: { "rate": 5.0 }
 * 
 * @returns {Object} 200 - Updated rating object
 * @returns {Object} 400 - Missing ratingID or rating not found
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @validation
 * - User must be authenticated
 * - RatingID must be valid ObjectId
 * - Rating must exist in database
 * - New rate must be between 0.0 and 5.0 if provided
 */
router.put('/:ratingID', verifyToken, ratingController.updateRating);

/**
 * @route DELETE /api/ratings/:ratingID
 * @description Delete a rating permanently
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} ratingID - Rating's ObjectId in URL parameter
 * 
 * @example
 * DELETE /api/ratings/64f5a8b4c2d1e9f3a1b2c3d6
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * 
 * @returns {Object} 200 - Success message confirming deletion
 * @returns {Object} 400 - Missing ratingID or rating not found
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @warning This operation is irreversible and affects movie statistics
 * @validation
 * - User must be authenticated
 * - RatingID must be valid ObjectId
 * - Rating must exist in database
 */
router.delete('/:ratingID', verifyToken, ratingController.deleteRating);


module.exports = router;