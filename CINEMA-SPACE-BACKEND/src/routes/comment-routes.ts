/**
 * @fileoverview Express routes configuration for comment endpoints
 * @module CommentRoutes
 * @requires express
 * @requires ../apps/comment/controller
 * @requires ../middlewares/authentication
 * @author 2D3J Web Development
 */

import express from 'express';
import { CommentController } from '../apps/comment/controller';
import { verifyToken } from '../middlewares/authentication';

const commentController = new CommentController();
const router = express.Router();

/**
 * @route POST /api/comments/:movieID
 * @description Create a new comment for a specific movie
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} movieID - Movie's ObjectId in URL parameter
 * @body {string} comment - Comment text content (max 1000 characters)
 * 
 * @example
 * POST /api/comments/64f5a8b4c2d1e9f3a1b2c3d5
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * Body: { "comment": "Amazing movie! The cinematography was spectacular." }
 * 
 * @returns {Object} 200 - Created comment object with user and movie details
 * @returns {Object} 400 - Missing movieID or comment creation failed
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @validation
 * - User must be authenticated
 * - MovieID must be valid ObjectId
 * - Comment text required and ≤ 1000 characters
 * - User and movie must exist in database
 */
router.post('/:movieID', verifyToken, commentController.createComment);

/**
 * @route GET /api/comments/get-for-movies/:movieID
 * @description Get all comments for a specific movie
 * @access Public (no authentication required)
 * 
 * @param {string} movieID - Movie's ObjectId in URL parameter
 * 
 * @example
 * GET /api/comments/get-for-movies/64f5a8b4c2d1e9f3a1b2c3d5
 * 
 * @returns {Array} 200 - Array of comment objects including:
 * - comment text, user email, movie title, timestamps
 * - user_id and movie_id for reference
 * - Complete comment metadata for display
 * @returns {Object} 400 - Missing movieID parameter
 * @returns {Object} 500 - Server error
 */
router.get('/get-for-movies/:movieID', commentController.getAllCommentsMovie);

/**
 * @route PUT /api/comments/:commentID
 * @description Update an existing comment
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} commentID - Comment's ObjectId in URL parameter
 * @body {string} [comment] - Updated comment text (max 1000 characters)
 * @body {Object} [otherFields] - Other comment fields to update
 * 
 * @example
 * PUT /api/comments/64f5a8b4c2d1e9f3a1b2c3d6
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * Body: { "comment": "Updated: This movie was even better on second viewing!" }
 * 
 * @returns {Object} 200 - Updated comment object with new updatedAt timestamp
 * @returns {Object} 400 - Missing commentID or comment not found
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @validation
 * - User must be authenticated
 * - CommentID must be valid ObjectId
 * - Comment must exist in database
 * - New comment text must be ≤ 1000 characters if provided
 */
router.put('/:commentID', verifyToken, commentController.updateComment);

/**
 * @route DELETE /api/comments/:commentID
 * @description Delete a comment permanently
 * @access Private (requires JWT authentication)
 * @middleware verifyToken - Validates JWT and extracts user information
 * 
 * @param {string} commentID - Comment's ObjectId in URL parameter
 * 
 * @example
 * DELETE /api/comments/64f5a8b4c2d1e9f3a1b2c3d6
 * Headers: { Authorization: "Bearer <jwt-token>" }
 * 
 * @returns {Object} 200 - Success message confirming deletion
 * @returns {Object} 400 - Missing commentID or comment not found
 * @returns {Object} 401 - Invalid or missing JWT token
 * @returns {Object} 500 - Server error
 * 
 * @security Requires valid JWT token in Authorization header
 * @warning This operation is irreversible and permanently deletes the comment
 * @validation
 * - User must be authenticated
 * - CommentID must be valid ObjectId
 * - Comment must exist in database
 */
router.delete('/:commentID', verifyToken, commentController.deleteComment);

module.exports = router;