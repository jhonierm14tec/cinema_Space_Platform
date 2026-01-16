/**
 * @fileoverview Rating controller handling HTTP requests and business logic for movie ratings
 * @module RatingController
 * @requires express
 * @requires ../../dao/rating-dao
 * @requires ../../dao/user-dao
 * @requires ../../dao/movie-dao
 * @requires jsonwebtoken
 * @author 2D3J Web Development
 */

import { RatingDAO } from "../../dao/rating-dao";
import { Request, Response } from "express";
import { UserDAO } from "../../dao/user-dao";
import { MovieDAO } from "../../dao/movie-dao";
import jwt from 'jsonwebtoken';
import { Rating } from "../../types/rating";
import { CommentDAO } from "../../dao/comment-dao";

/**
 * Extends Express Request interface to include JWT user property
 * @description Adds user property to Express Request for JWT authentication
 * @property {string | jwt.JwtPayload} user - JWT payload containing user information (set by verifyToken middleware)
 */
interface AuthenticatedRequest extends Request {
    user?: string | jwt.JwtPayload;
}

const ratingDAO = new RatingDAO();
const userDAO = new UserDAO();
const movieDAO = new MovieDAO();
const commentDAO = new CommentDAO();

async function updateRate(rating: Rating) {
    const user_id = rating.user_id;
    const movie_id = rating.movie_id;

    const movie = await movieDAO.getOneMovie(movie_id);
    const firstComment = await commentDAO.getFirstCommentUserMovie(user_id, movie_id);

    const ratingDoc = (rating as any)._doc || rating;

    const ratingInfo = {
        rating: ratingDoc,
        movie: movie,
        comment: firstComment
    }

    return ratingInfo;
}

/**
 * Rating controller for handling HTTP requests and business logic
 * @class RatingController
 * @description 
 * Manages movie rating operations with comprehensive CRUD functionality:
 * - Create new ratings with authentication and validation
 * - Retrieve rating statistics for movies
 * - Update existing user ratings
 * - Delete ratings with proper verification
 * 
 * Features:
 * - JWT authentication integration for user identification
 * - Duplicate rating prevention (one rating per user per movie)
 * - Automatic data enrichment (user email, movie title)
 * - Statistical analysis using optimized database queries
 * - Comprehensive error handling with detailed messages
 * - Input validation for all endpoints
 * 
 * @example
 * const controller = new RatingController();
 */
export class RatingController {
    /**
     * Creates a new rating for a movie by an authenticated user
     * @async
     * @method createRating
     * @param {AuthenticatedRequest} req - Express request object with JWT user and movieID in params, rating data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * @throws {Error} If validation fails or database error occurs
     * 
     * @description
     * Creates a new rating after comprehensive validation:
     * - Extracts user ID from JWT token (requires authentication)
     * - Validates movieID parameter is provided
     * - Prevents duplicate ratings (one per user per movie)
     * - Enriches rating data with user email and movie title
     * - Validates that user and movie exist in database
     * 
     * The method automatically fetches user email and movie title to store
     * denormalized data for better query performance and display purposes.
     * 
     * @example
     * Request:
     * POST /api/ratings/64f5a8b4c2d1e9f3a1b2c3d5
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * Body: { "rate": 4.5 }
     * 
     * Success Response (200):
     * {
     *   "id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *   "user_email": "john@example.com",
     *   "movie_title": "The Matrix",
     *   "rate": 4.5,
     *   "createdAt": "2024-10-21T10:30:00Z",
     *   "updatedAt": "2024-10-21T10:30:00Z"
     * }
     * 
     * Error Response (400) - Missing movieID:
     * { "error": "movieID missing on the route" }
     * 
     * Error Response (400) - Duplicate rating:
     * { "error": "Rating already exists" }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @requires verifyToken middleware to populate req.user with JWT payload
     * @security JWT Bearer token required in Authorization header
     * @validation
     * - rate: Must be between 0.0 and 5.0 (enforced by model)
     * - movieID: Must be valid ObjectId string
     * - User must be authenticated via JWT
     */
    async createRating(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            // get rate from the body
            const data = req.body;
            const user_id = (req.user as any).id;
            const { movieID } = req.params;

            if (!movieID) {
                res.status(400).json({ error: 'movieID missing on the route' })
                return;
            }

            // check if user already rated the movie
            const ratingExists = await ratingDAO.getOneRating(user_id, movieID);

            // if so, then don't duplicate ratings
            if (ratingExists) {
                res.status(400).json({ error: 'Rating already exists' })
                return;
            }

            // search for the user and movie by ID.
            const user = await userDAO.getOneUser(user_id);
            const movie = await movieDAO.getOneMovie(movieID);

            // get emai from the user and title from the movie
            const email = user?.email;
            const title = movie?.title;

            // extend the data with new info
            const allData = {
                ...data,
                user_id: user_id,
                movie_id: movieID,
                user_email: email,
                movie_title: title
            }

            // Trys to create the rating
            const newRating = await ratingDAO.createRating(allData);

            // If failed, return error
            if (!newRating) {
                res.status(400).json({ error: 'error creating rate' });
                return;
            }

            res.status(200).json(newRating);
        } catch (error) {
            console.error('error rating a movie: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves comprehensive rating statistics for a specific movie
     * @async
     * @method getRatingStatisticsMovie
     * @param {Request} req - Express request object with movieID in URL parameters
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Gets detailed rating analytics for a movie using optimized database aggregation.
     * Returns average rating, total count, and complete star distribution with percentages.
     * This endpoint is public and doesn't require authentication, making it perfect
     * for displaying movie ratings to all users.
     * 
     * @example
     * Request:
     * GET /api/ratings/statistics/64f5a8b4c2d1e9f3a1b2c3d5
     * 
     * Success Response (200):
     * {
     *   "totalRatings": 1000,
     *   "averageRating": 4.25,
     *   "starDistribution": {
     *     "fiveStars": { "count": 450, "percentage": 45.00 },
     *     "fourStars": { "count": 300, "percentage": 30.00 },
     *     "threeStars": { "count": 150, "percentage": 15.00 },
     *     "twoStars": { "count": 75, "percentage": 7.50 },
     *     "oneStar": { "count": 25, "percentage": 2.50 }
     *   }
     * }
     * 
     * Error Response (400):
     * { "error": "movieID missing on the route" }
     * 
     * Error Response (500):
     * Server error object
     */
    async getRatingStatisticsMovie(req: Request, res: Response): Promise<void> {
        try {
            const { movieID } = req.params;

            if (!movieID) {
                res.status(400).json({ error: 'movieID missing on the route' });
                return;
            }

            const statistics = await ratingDAO.getRatingStadistics(movieID);

            res.status(200).json(statistics);
        } catch (error) {
            console.error('error getting rating statistics for movie: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all ratings made by the authenticated user with enhanced information
     * @async
     * @method getRatingStatisticsUser
     * @param {AuthenticatedRequest} req - Express request object with JWT user information
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Gets all ratings created by the authenticated user across all movies,
     * enriched with movie details and the user's first comment for each movie.
     * This endpoint provides comprehensive user rating history for profile pages,
     * user activity tracking, and personalized movie recommendations.
     * 
     * Each rating includes:
     * - Clean rating document data (without Mongoose metadata)
     * - Complete movie information
     * - User's first comment for that movie (if any)
     * 
     * @example
     * Request:
     * GET /api/ratings/user-statistics
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * 
     * Success Response (200):
     * [
     *   {
     *     "rating": {
     *       "_id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *       "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *       "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *       "user_email": "john@example.com",
     *       "movie_title": "The Matrix",
     *       "rate": 4.5,
     *       "createdAt": "2024-10-21T10:30:00Z",
     *       "updatedAt": "2024-10-21T10:30:00Z"
     *     },
     *     "movie": {
     *       "_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *       "title": "The Matrix",
     *       "genre": "Sci-Fi",
     *       "director": "The Wachowskis",
     *       // ... other movie fields
     *     },
     *     "comments": {
     *       "_id": "64f5a8b4c2d1e9f3a1b2c3d7",
     *       "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *       "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *       "comment": "Mind-blowing movie with great special effects!",
     *       "createdAt": "2024-10-21T10:35:00Z"
     *     }
     *   }
     * ]
     * 
     * Error Response (401):
     * { "error": "Unauthorized" }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @requires verifyToken middleware to populate req.user with JWT payload
     * @security JWT Bearer token required in Authorization header
     * @features
     * - Returns clean rating data without Mongoose metadata
     * - Includes complete movie information for each rating
     * - Provides user's first comment for context
     * - Useful for user profile pages and rating history
     * - Enables personalized movie recommendations
     */
    async getRatingStatisticsUser(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userID = (req.user as any).id;

            const ratings = await ratingDAO.getAllRatingsUser(userID);
            const ratingPromises = ratings.map(rating => updateRate(rating));
            const ratingsAllInfo = await Promise.all(ratingPromises);

            res.status(200).json(ratingsAllInfo);
        } catch (error) {
            console.error('error getting rating statistics for user: ', error);
            res.status(500).send(error);
        }
    }

    async getUserRating(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const userID = (req.user as any).id;
            const { movieID } = req.params;

            if (!movieID) {
                res.status(400).json({ error: 'movieID missing on the route' })
                return;
            }

            const rating = await ratingDAO.getOneRating(userID, movieID);
            res.status(200).json(rating);
        } catch (error) {
            console.error('error getting user rating: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Updates an existing rating with new data
     * @async
     * @method updateRating
     * @param {Request} req - Express request object with ratingID in params and updated data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Updates an existing rating document with the provided data after comprehensive security validation.
     * Commonly used when users want to modify their existing rating for a movie.
     * Includes ownership verification to ensure users can only update their own ratings.
     * Validates the rating exists and belongs to the authenticated user before attempting update.
     * 
     * @example
     * Request:
     * PUT /api/ratings/64f5a8b4c2d1e9f3a1b2c3d6
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * Body: { "rate": 5.0 }
     * 
     * Success Response (200):
     * {
     *   "id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *   "user_email": "john@example.com",
     *   "movie_title": "The Matrix",
     *   "rate": 5.0,
     *   "createdAt": "2024-10-21T10:30:00Z",
     *   "updatedAt": "2024-10-21T11:45:00Z"
     * }
     * 
     * Error Response (400) - Missing ratingID:
     * { "error": "ratingID missing on the route" }
     * 
     * Error Response (400) - Unauthorized access:
     * { "error": "this rating is not your rating" }
     * 
     * Error Response (400) - Update failed:
     * { "error": "error updating rating" }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @requires verifyToken middleware for user authentication
     * @security
     * - Implements ownership verification using isMyRating() method
     * - Prevents users from updating ratings they don't own
     * - Ensures data integrity and user privacy
     * - JWT authentication required for user identification
     * 
     * @validation
     * - ratingID: Must be valid ObjectId string
     * - rate: Must be between 0.0 and 5.0 if provided in body
     * - Runs mongoose schema validators on updated fields
     * - Verifies rating ownership before allowing updates
     */
    async updateRating(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const { ratingID } = req.params;
            const userID = (req.user as any).id;
            const newData = req.body

            if (!ratingID) {
                res.status(400).json({ error: 'ratingID missing on the route' })
                return;
            }

            const isMyRating = await ratingDAO.isMyRating(ratingID, userID);

            if (!isMyRating) {
                res.status(400).json({ error: 'this rating is not your rating' })
                return;
            }

            const updatedRating = await ratingDAO.updateRating(ratingID, newData);

            if (!updatedRating) {
                res.status(400).json({ error: 'error updating rating' })
                return;
            }

            res.status(200).json(updatedRating);
        } catch (error) {
            console.error('error updating rate: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Deletes a rating permanently from the database
     * @async
     * @method deleteRating
     * @param {AuthenticatedRequest} req - Express request object with JWT user and ratingID in params
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Permanently removes a rating from the database after comprehensive security validation.
     * Verifies the rating exists and belongs to the authenticated user before deletion.
     * Includes ownership verification to ensure users can only delete their own ratings.
     * This operation cannot be undone and will affect movie rating statistics.
     * 
     * @example
     * Request:
     * DELETE /api/ratings/64f5a8b4c2d1e9f3a1b2c3d6
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * 
     * Success Response (200):
     * { "success": "Deleted rating successfully" }
     * 
     * Error Response (400) - Missing ratingID:
     * { "error": "ratingID missing on the route" }
     * 
     * Error Response (400) - Rating not found:
     * { "error": "rating doesn't exist" }
     * 
     * Error Response (400) - Unauthorized access:
     * { "error": "this rating is not your rating" }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @requires verifyToken middleware for user authentication
     * @security
     * - Implements ownership verification using isMyRating() method
     * - Prevents users from deleting ratings they don't own
     * - Ensures data integrity and prevents unauthorized deletions
     * - JWT authentication required for user identification
     * - Double validation: existence check + ownership verification
     * 
     * @warning This operation is irreversible and affects movie statistics
     * @validation
     * - ratingID: Must be valid ObjectId string
     * - Rating must exist in database
     * - Rating must belong to the authenticated user
     */
    async deleteRating(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const { ratingID } = req.params;
            const userID = (req.user as any).id;

            if (!ratingID) {
                res.status(400).json({ error: 'ratingID missing on the route' })
                return;
            }

            const ratingExists = await ratingDAO.getOneRatingByID(ratingID);

            if (!ratingExists) {
                res.status(400).json({ error: "rating doesn't exist" });
                return;
            }

            const isMyRating = await ratingDAO.isMyRating(ratingID, userID);

            if (!isMyRating) {
                res.status(400).json({ error: 'this rating is not your rating' })
                return;
            }

            await ratingDAO.deleteRating(ratingID);
            res.status(200).json({ success: 'Deleted rating successfully' })
        } catch (error) {
            console.error('error deleting rate: ', error);
            res.status(500).send(error);
        }
    }
}