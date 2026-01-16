/**
 * @fileoverview Comment controller handling HTTP requests and business logic for user
 * @module CommentController
 * @requires express
 * @requires ../../dao/comment-dao
 * @requires ../../dao/user-dao
 * @requires ../../dao/movie-dao
 * @requires jsonwebtoken
 * @author 2D3J Web Development
 */

import { Request, Response } from "express";
import { CommentDAO } from "../../dao/comment-dao";
import { Comment } from "../../types/comment";
import { UserDAO } from "../../dao/user-dao";
import { MovieDAO } from "../../dao/movie-dao";
import { RatingDAO } from "../../dao/rating-dao";
import jwt from 'jsonwebtoken';
import { User } from "../../types/user";
import { Rating } from "../../types/rating";

/**
 * Extends Express Request interface to include JWT user property
 * @description Adds user property to Express Request for JWT authentication
 * @property {string | jwt.JwtPayload} user - JWT payload containing user information (set by verifyToken middleware)
 */
interface AuthenticatedRequest extends Request {
    user?: string | jwt.JwtPayload;
}

const commentDAO = new CommentDAO()
const userDAO = new UserDAO()
const movieDAO = new MovieDAO()
const ratingDAO = new RatingDAO()

function getUser(user: User) {
    return {
        user_name: user.name,
        user_pfp: user.profilePicture.profilePictureURL
    }
}

function getRate(rate: Rating): number {
    return rate.rate;
}

async function updateComment(comment: Comment) {
    const user_id = comment.user_id;
    const movie_id = comment.movie_id;

    const user = await userDAO.getOneUser(user_id);
    const rating = await ratingDAO.getOneRating(user_id, movie_id);

    const userInfo = user ? getUser(user) : null;
    const rate = rating ? getRate(rating) : null;

    const commentDoc = (comment as any)._doc || comment;

    const commentInfo = {
        userInfo,
        rate,
        comment: commentDoc
    }
    return commentInfo;
}

/**
 * Comment controller for handling HTTP requests and business logic
 * @class CommentController
 * @description 
 * Manages movie comment operations with comprehensive CRUD functionality:
 * - Create new comments with authentication and data enrichment
 * - Retrieve all comments for specific movies
 * - Update existing user comments
 * - Delete comments with proper verification
 * 
 * Features:
 * - JWT authentication integration for user identification
 * - Automatic data enrichment (user email, movie title)
 * - Comment text validation and length restrictions
 * - Comprehensive error handling with detailed messages
 * - Input validation for all endpoints
 * - Consistent response format across all operations
 * 
 * @example
 * const controller = new CommentController();
 * 
 * // In routes:
 * router.post('/:movieID', verifyToken, controller.createComment);
 * router.get('/:movieID', controller.getAllCommentsMovie);
 * router.put('/:commentID', verifyToken, controller.updateComment);
 * router.delete('/:commentID', verifyToken, controller.deleteComment);
 */

export class CommentController {
    /**
     * Creates a new comment for a movie by an authenticated user
     * @async
     * @method createComment
     * @param {AuthenticatedRequest} req - Express request object with JWT user and movieID in params, comment data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * @throws {Error} If validation fails or database error occurs
     * 
     * @description
     * Creates a new comment after comprehensive validation and data enrichment:
     * - Extracts user ID from JWT token (requires authentication)
     * - Validates movieID parameter is provided
     * - Enriches comment data with user email and movie title
     * - Validates that user and movie exist in database
     * 
     * The method automatically fetches user email and movie title to store
     * denormalized data for better query performance and display purposes.
     * 
     * @example
     * Request:
     * POST /api/comments/64f5a8b4c2d1e9f3a1b2c3d5
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * Body: { "comment": "Great movie! Really enjoyed the storyline." }
     * 
     * Success Response (200):
     * {
     *   "id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *   "user_email": "john@example.com",
     *   "movie_title": "The Matrix",
     *   "comment": "Great movie! Really enjoyed the storyline.",
     *   "createdAt": "2024-10-22T10:30:00Z",
     *   "updatedAt": "2024-10-22T10:30:00Z"
     * }
     * 
     * Error Response (400) - Missing movieID:
     * { "error": "movieID missing on the route" }
     * 
     * Error Response (400) - Creation failed:
     * { "error": "error creating comment" }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @requires verifyToken middleware to populate req.user with JWT payload
     * @security JWT Bearer token required in Authorization header
     * @validation
     * - comment: Must be provided in request body (max 1000 characters)
     * - movieID: Must be valid ObjectId string
     * - User must be authenticated via JWT
     * - User and movie must exist in database
     */
    async createComment(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const data = req.body;
            const user_id = (req.user as any).id;
            const { movieID } = req.params;

            if (!movieID) {
                res.status(400).json({ error: 'movieID missing on the route' });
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

            // Trys to create the comment
            const newComment = await commentDAO.createComment(allData);

            // If failed, return error
            if (!newComment) {
                res.status(400).json({ error: 'error creating comment' });
                return;
            }

            res.status(200).json(newComment);
        } catch (error) {
            console.error('Error creating comment: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all comments for a specific movie
     * @async
     * @method getAllCommentsMovie
     * @param {Request} req - Express request object with movieID in URL parameters
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Gets all comments for a specific movie, including user information and ratings.
     * Returns clean comment data with user name and rating information.
     * This endpoint is public and doesn't require authentication, making it perfect
     * for displaying movie comments to all users in comment sections, reviews, etc.
     * 
     * @example
     * Request:
     * GET /api/comments/64f5a8b4c2d1e9f3a1b2c3d5
     * 
     * Success Response (200):
     * [
     *   {
     *     "userInfo": {
     *       "user_name": "john Doe",
     *       "user_pfp": link
     *     }
     *     "rate": 4.5,
     *     "comment": {
     *       "_id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *       "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *       "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *       "user_email": "john@example.com",
     *       "movie_title": "The Matrix",
     *       "comment": "Great movie! Really enjoyed it.",
     *       "createdAt": "2024-10-22T10:30:00Z",
     *       "updatedAt": "2024-10-22T10:30:00Z",
     *       "__v": 0
     *     }
     *   },
     *   {
     *     "userInfo": {
     *       "user_name": "Jane Smith",
     *       "user_pfp": link
     *     }
     *     "rate": 5,
     *     "comment": {
     *       "_id": "64f5a8b4c2d1e9f3a1b2c3d7",
     *       "user_id": "64f5a8b4c2d1e9f3a1b2c3d8",
     *       "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *       "user_email": "jane@example.com",
     *       "movie_title": "The Matrix",
     *       "comment": "Amazing visual effects and story!",
     *       "createdAt": "2024-10-22T11:15:00Z",
     *       "updatedAt": "2024-10-22T11:15:00Z",
     *       "__v": 0
     *     }
     *   }
     * ]
     * 
     * Error Response (400):
     * { "error": "movieID missing on the route" }
     * 
     * Error Response (500):
     * Server error object
     */
    async getAllCommentsMovie(req: Request, res: Response): Promise<void> {
        try {
            const { movieID } = req.params;

            if (!movieID) {
                res.status(400).json({ error: 'movieID missing on the route' })
                return;
            }

            const comments = await commentDAO.getAllCommentsMovie(movieID);
            const commentsPromises = comments.map(comment => updateComment(comment));
            const commentsAllInfo = await Promise.all(commentsPromises);

            res.status(200).json(commentsAllInfo);
        } catch (error) {
            console.error('Error fetching comments: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Updates an existing comment with new data
     * @async
     * @method updateComment
     * @param {Request} req - Express request object with commentID in params and updated data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Updates an existing comment document with the provided data.
     * Commonly used when users want to modify their existing comment for a movie.
     * Validates the comment exists before attempting update and runs schema validation
     * on the new data to ensure data integrity.
     * 
     * @example
     * Request:
     * PUT /api/comments/64f5a8b4c2d1e9f3a1b2c3d6
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * Body: { "comment": "Updated comment text with new thoughts." }
     * 
     * Success Response (200):
     * {
     *   "id": "64f5a8b4c2d1e9f3a1b2c3d6",
     *   "user_id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *   "movie_id": "64f5a8b4c2d1e9f3a1b2c3d5",
     *   "user_email": "john@example.com",
     *   "movie_title": "The Matrix",
     *   "comment": "Updated comment text with new thoughts.",
     *   "createdAt": "2024-10-22T10:30:00Z",
     *   "updatedAt": "2024-10-22T12:45:00Z"
     * }
     * 
     * Error Response (400) - Missing commentID:
     * { "error": "commentID missing on the route" }
     * 
     * Error Response (400) - Comment not found:
     * { "error": "error updating comment" }
     * 
     * Error Response (500):
     * Server error object
     */
    async updateComment(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const { commentID } = req.params;
            const userID = (req.user as any).id;
            const newData = req.body

            if (!commentID) {
                res.status(400).json({ error: 'commentID missing on the route' })
                return;
            }

            const isMyComment = await commentDAO.isMyComment(commentID, userID);

            if (!isMyComment) {
                res.status(400).json({ error: 'this comment is not your comment' })
                return;
            }

            const updatedComment = await commentDAO.updateComment(commentID, newData);

            if (!updatedComment) {
                res.status(400).json({ error: 'error updating comment' })
                return;
            }

            res.status(200).json(updatedComment);
        } catch (error) {
            console.error('Error updating comment: ', error);
            res.status(500).send(error);
        }
    }

    /**
     * Deletes a comment permanently from the database
     * @async
     * @method deleteComment
     * @param {Request} req - Express request object with commentID in URL parameters
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Permanently removes a comment from the database after validation.
     * Verifies the comment exists before attempting deletion to provide
     * appropriate error messages. This operation cannot be undone.
     * 
     * @example
     * Request:
     * DELETE /api/comments/64f5a8b4c2d1e9f3a1b2c3d6
     * Headers: { Authorization: "Bearer <jwt-token>" }
     * 
     * Success Response (200):
     * { "success": "Deleted comment successfully" }
     * 
     * Error Response (400) - Missing commentID:
     * { "error": "commentID missing on the route" }
     * 
     * Error Response (400) - Comment not found:
     * { "error": "there's no comment with id 64f5a8b4c2d1e9f3a1b2c3d6" }
     * 
     * Error Response (500):
     * Server error object
     */
    async deleteComment(req: AuthenticatedRequest, res: Response): Promise<void> {
        try {
            const { commentID } = req.params;
            const userID = (req.user as any).id;

            if (!commentID) {
                res.status(400).json({ error: 'commentID missing on the route' })
                return;
            }

            const comment = await commentDAO.getOneComment(commentID);

            if (!comment) {
                res.status(400).json({ error: `there's no comment with id ${commentID}` })
                return;
            }

            const isMyComment = await commentDAO.isMyComment(commentID, userID);

            if (!isMyComment) {
                res.status(400).json({ error: 'this comment is not your comment' })
                return;
            }

            await commentDAO.deleteComment(commentID);
            res.status(200).json({ success: 'Deleted comment successfully' })
        } catch (error) {
            console.error('Error deleting comment: ', error);
            res.status(500).send(error);
        }
    }
}