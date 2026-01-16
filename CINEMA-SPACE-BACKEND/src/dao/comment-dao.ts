/**
 * @fileoverview Data Access Object for Comment entity database operations
 * @module CommentDAO
 * @requires mongoose
 * @requires ../models/comment-model
 * @requires ../types/comment
 * @author 2D3J Web Development
 */

import { Types } from "mongoose";
import { CommentModel } from "../models/comment-model";
import { Comment } from "../types/comment";

/**
 * Comment Data Access Object for handling all comment-related database operations
 * @class CommentDAO
 * @description 
 * Manages comment data persistence with MongoDB, providing:
 * - Complete CRUD operations for comments
 * - User-specific and movie-specific queries
 * - Comment text validation and length restrictions (max 1000 chars)
 * - Automatic timestamp management (createdAt, updatedAt)
 * 
 * Features:
 * - Automatic ObjectId conversion for MongoDB compatibility
 * - User and movie association management
 * - Denormalized data storage for better query performance
 * - Consistent error handling
 * - Schema validation enforcement
 * 
 * @example
 * const commentDAO = new CommentDAO();
 * 
 * // Create a new comment
 * const comment = await commentDAO.createComment({
 *   user_id: "64f5a8b4c2d1e9f3a1b2c3d4",
 *   movie_id: "64f5a8b4c2d1e9f3a1b2c3d5",
 *   comment: "Great movie! Loved every minute of it.",
 *   user_email: "user@example.com",
 *   movie_title: "The Matrix"
 * });
 * 
 * // Get all comments for a movie
 * const movieComments = await commentDAO.getAllCommentsMovie(movieId);
 */
export class CommentDAO {
    /**
     * Creates a new comment in the database
     * @async
     * @method createComment
     * @param {Comment} data - Comment object containing all required fields
     * @returns {Promise<Comment>} Promise that resolves to the created comment document
     * @throws {Error} If validation fails or database error occurs
     * 
     * @description
     * Creates a new comment entry in MongoDB with automatic timestamp generation.
     * The comment data should include user_id, movie_id, comment text, user_email, and movie_title.
     * 
     * @example
     * const newComment = await commentDAO.createComment({
     *   user_id: "64f5a8b4c2d1e9f3a1b2c3d4",
     *   movie_id: "64f5a8b4c2d1e9f3a1b2c3d5",
     *   comment: "Amazing movie! The cinematography was spectacular.",
     *   user_email: "john@example.com",
     *   movie_title: "The Matrix"
     * });
     * 
     * @validation
     * - comment: Required string, max 1000 characters
     * - user_id: Must be a valid ObjectId string
     * - movie_id: Must be a valid ObjectId string
     * - user_email: Required string field
     * - movie_title: Required string field
     */
    async createComment(data: Comment): Promise<Comment> {
        const comment = new CommentModel(data);
        return await comment.save();
    }

    /**
     * Retrieves a comment by its unique document ID
     * @async
     * @method getOneComment
     * @param {string} commentID - The comment's document ObjectId as string
     * @returns {Promise<Comment | null>} Promise that resolves to comment document or null if not found
     * 
     * @description
     * Finds a comment document using its MongoDB _id field.
     * This method is typically used for update and delete operations
     * where you need to verify the comment exists before modifying it.
     * 
     * @example
     * // Verify comment exists before updating
     * const comment = await commentDAO.getOneComment("64f5a8b4c2d1e9f3a1b2c3d6");
     * if (comment) {
     *   console.log(`Comment by ${comment.user_email}: ${comment.comment}`);
     *   // Comment exists, safe to update
     *   await commentDAO.updateComment(commentId, newData);
     * }
     * 
     * @example
     * // Get comment details for display
     * const commentDetails = await commentDAO.getOneComment(commentId);
     */
    async getOneComment(commentID: string): Promise<Comment | null> {
        return await CommentModel.findById(commentID);
    }

    /**
     * Verifies if a specific comment belongs to a given user (ownership verification)
     * @async
     * @method isMyComment
     * @param {string} commentID - The comment's document ObjectId as string
     * @param {string} userID - The user's ObjectId as string to verify ownership
     * @returns {Promise<Comment | null>} Promise that resolves to comment document if user owns it, null otherwise
     * 
     * @description
     * Checks if a comment document belongs to a specific user by matching both
     * the comment ID and user ID. This is crucial for security to ensure users
     * can only modify or delete their own comments.
     * 
     * @example
     * // Verify user owns comment before allowing update
     * const userComment = await commentDAO.isMyComment(commentId, userId);
     * if (userComment) {
     *   console.log("User can modify this comment");
     *   await commentDAO.updateComment(commentId, newData);
     * } else {
     *   console.log("Access denied - comment belongs to another user");
     * }
     * 
     * @example
     * // Security check before deletion
     * const ownedComment = await commentDAO.isMyComment("64f5a8b4c2d1e9f3a1b2c3d6", "64f5a8b4c2d1e9f3a1b2c3d4");
     * if (ownedComment) {
     *   await commentDAO.deleteComment(commentId);
     * } else {
     *   throw new Error("Unauthorized: Cannot delete another user's comment");
     * }
     * 
     * @example
     * // Check ownership for comment moderation
     * const isOwner = await commentDAO.isMyComment(commentId, currentUserId);
     * if (isOwner) {
     *   // Allow edit/delete options in UI
     *   showEditOptions(true);
     * }
     * 
     * @security
     * - Essential for preventing unauthorized comment modifications
     * - Should be used before any update or delete operations
     * - Prevents users from modifying comments they don't own
     * - Helps maintain data integrity and user privacy
     * - Protects against malicious comment manipulation
     */
    async isMyComment(commentID: string, userID: string): Promise<Comment | null> {
        const user_id = new Types.ObjectId(userID);
        return await CommentModel.findOne({ '_id': commentID, 'user_id': user_id });
    }

    /**
     * Retrieves all comments for a specific movie
     * @async
     * @method getAllCommentsMovie
     * @param {string} movieID - The movie's ObjectId as string
     * @returns {Promise<Comment[]>} Promise that resolves to array of comment documents
     * 
     * @description
     * Finds all comment documents for a specific movie, including user information
     * and comment text. Perfect for displaying comment sections, movie reviews,
     * or building social features around movies.
     * 
     * @example
     * // Get all comments for a movie to display in UI
     * const movieComments = await commentDAO.getAllCommentsMovie("64f5a8b4c2d1e9f3a1b2c3d5");
     * movieComments.forEach(comment => {
     *   console.log(`${comment.user_email}: ${comment.comment}`);
     * });
     * 
     * @example
     * // Get comments count for a movie
     * const comments = await commentDAO.getAllCommentsMovie(movieId);
     * console.log(`This movie has ${comments.length} comments`);
     * 
     * @example
     * // Display recent comments (you may want to add sorting)
     * const comments = await commentDAO.getAllCommentsMovie(movieId);
     * // Note: Consider adding .sort({ createdAt: -1 }) for recent first
     */
    async getAllCommentsMovie(movieID: string): Promise<Comment[]> {
        const movie_id = new Types.ObjectId(movieID);
        return await CommentModel.find({ 'movie_id': movie_id });
    }

    /**
     * Retrieves all comments made by a specific user
     * @async
     * @method getAllCommentsUser
     * @param {string} userID - The user's ObjectId as string
     * @returns {Promise<Comment[]>} Promise that resolves to array of user's comment documents
     * 
     * @description
     * Finds all comments created by a specific user across all movies.
     * Useful for displaying user's comment history, building user profiles,
     * or showing personalized activity feeds.
     * 
     * @example
     * // Get user's comment history for profile page
     * const userComments = await commentDAO.getAllCommentsUser("64f5a8b4c2d1e9f3a1b2c3d4");
     * console.log(`User has commented on ${userComments.length} movies`);
     * 
     * @example
     * // Display user's recent movie comments
     * const comments = await commentDAO.getAllCommentsUser(userId);
     * comments.forEach(comment => {
     *   console.log(`On "${comment.movie_title}": ${comment.comment}`);
     * });
     * 
     * @example
     * // Get user activity for moderation purposes
     * const userActivity = await commentDAO.getAllCommentsUser(userId);
     * const recentComments = userActivity.filter(c => 
     *   new Date(c.createdAt) > new Date(Date.now() - 24*60*60*1000)
     * );
     */
    async getAllCommentsUser(userID: string): Promise<Comment[]> {
        const user_id = new Types.ObjectId(userID);
        return await CommentModel.find({ 'user_id': user_id });
    }

    /**
     * Retrieves the first comment made by a specific user for a specific movie
     * @async
     * @method getFirstCommentUserMovie
     * @param {string} userID - The user's ObjectId as string
     * @param {string} movieID - The movie's ObjectId as string
     * @returns {Promise<Comment | null>} Promise that resolves to the first comment document or null if none found
     * 
     * @description
     * Finds the first comment document created by a specific user for a specific movie,
     * ordered by creation date (oldest first). This is useful for displaying the user's
     * initial thoughts or first impression about a movie.
     * 
     * @example
     * // Get user's first comment for a movie
     * const firstComment = await commentDAO.getFirstCommentUserMovie("64f5a8b4c2d1e9f3a1b2c3d4", "64f5a8b4c2d1e9f3a1b2c3d5");
     * if (firstComment) {
     *   console.log(`User's first thought: ${firstComment.comment}`);
     * }
     * 
     * @example
     * // Display initial movie reaction in user profile
     * const initialReaction = await commentDAO.getFirstCommentUserMovie(userId, movieId);
     * console.log(`First impression: ${initialReaction?.comment || 'No comment yet'}`);
     */
    async getFirstCommentUserMovie(userID: string, movieID: string): Promise<Comment | null> {
        const user_id = new Types.ObjectId(userID);
        const movie_id = new Types.ObjectId(movieID);
        return await CommentModel.findOne({ 'user_id': user_id, 'movie_id': movie_id })
            .sort({ 'createdAt': 1 })
            .exec();
    }

    /**
     * Updates an existing comment with new data
     * @async
     * @method updateComment
     * @param {string} commentID - The comment's document ObjectId as string
     * @param {Partial<Comment>} newData - Object containing fields to update
     * @returns {Promise<Comment | null>} Promise that resolves to updated comment document or null if not found
     * 
     * @description
     * Updates an existing comment document with the provided data.
     * Commonly used when users want to edit their comment text for a movie.
     * Validates the new data against the comment schema before saving.
     * 
     * @example
     * // User updates their comment text
     * const updatedComment = await commentDAO.updateComment(commentId, {
     *   comment: "Updated: This movie was actually better than I first thought!"
     * });
     * 
     * @example
     * // Update multiple fields (though typically only comment text is updated)
     * const updated = await commentDAO.updateComment(commentId, {
     *   comment: "Revised comment with better thoughts.",
     *   user_email: "newemail@example.com" // if user changed email
     * });
     * 
     * @validation
     * - comment: Must be ≤ 1000 characters if provided
     * - Runs mongoose schema validators on all updated fields
     * - Validates that required fields remain present
     */
    async updateComment(commentID: string, newData: Partial<Comment>): Promise<Comment | null> {
        return await CommentModel.findByIdAndUpdate(commentID, newData, { new: true, runValidators: true });
    }

    /**
     * Permanently deletes a comment from the database
     * @async
     * @method deleteComment
     * @param {string} commentID - The comment's document ObjectId as string
     * @returns {Promise<void>} Promise that resolves when deletion is complete
     * 
     * @description
     * Permanently removes a comment document from the database.
     * This operation cannot be undone. Typically used when users want to
     * remove their comment for a movie or when moderators remove inappropriate content.
     * 
     * @example
     * // User removes their comment for a movie
     * await commentDAO.deleteComment("64f5a8b4c2d1e9f3a1b2c3d6");
     * console.log("Comment deleted successfully");
     * 
     * @example
     * // Verify comment exists before deleting
     * const comment = await commentDAO.getOneComment(commentId);
     * if (comment) {
     *   await commentDAO.deleteComment(commentId);
     * }
     * 
     * @example
     * // Moderation: bulk delete inappropriate comments
     * const inappropriateComments = await CommentModel.find({ 
     *   comment: { $regex: /inappropriate_pattern/i } 
     * });
     * for (const comment of inappropriateComments) {
     *   await commentDAO.deleteComment(comment._id.toString());
     * }
     */
    async deleteComment(commentID: string): Promise<void> {
        await CommentModel.findByIdAndDelete(commentID);
    }
}