/**
 * @fileoverview Rating Data Access Object (DAO) for MongoDB operations
 * @module RatingDAO
 * @requires mongoose
 * @requires ../models/rating-model
 * @requires ../types/rating
 * @author 2D3J Web Development
 */

import { Types } from "mongoose";
import { RatingModel } from "../models/rating-model";
import { Rating, RatingStatistics } from "../types/rating";

/**
 * Rating Data Access Object for handling all rating-related database operations
 * @class RatingDAO
 * @description 
 * Manages rating data persistence with MongoDB, providing:
 * - Complete CRUD operations for ratings
 * - Statistical analysis and aggregation
 * - User-specific and movie-specific queries
 * - Optimized queries using MongoDB aggregation pipeline
 * 
 * Features:
 * - Automatic ObjectId conversion for MongoDB compatibility
 * - Comprehensive rating statistics with star distribution
 * - Duplicate rating detection and prevention
 * - Performance-optimized aggregation queries
 * - Consistent error handling
 * 
 * @example
 * const ratingDAO = new RatingDAO();
 * 
 * // Create a new rating
 * const rating = await ratingDAO.createRating({
 *   user_id: "64f5a8b4c2d1e9f3a1b2c3d4",
 *   movie_id: "64f5a8b4c2d1e9f3a1b2c3d5",
 *   rate: 4.5,
 *   user_email: "user@example.com",
 *   movie_title: "The Matrix"
 * });
 * 
 * // Get statistics for a movie
 * const stats = await ratingDAO.getRatingStadistics(movieId);
 */
export class RatingDAO {
    /**
     * Creates a new rating in the database
     * @async
     * @method createRating
     * @param {Rating} data - Rating object containing all required fields
     * @returns {Promise<Rating>} Promise that resolves to the created rating document
     * @throws {Error} If validation fails or database error occurs
     * 
     * @description
     * Creates a new rating entry in MongoDB with automatic timestamp generation.
     * The rating data should include user_id, movie_id, rate, user_email, and movie_title.
     * 
     * @example
     * const newRating = await ratingDAO.createRating({
     *   user_id: "64f5a8b4c2d1e9f3a1b2c3d4",
     *   movie_id: "64f5a8b4c2d1e9f3a1b2c3d5",
     *   rate: 4.5,
     *   user_email: "john@example.com",
     *   movie_title: "The Matrix"
     * });
     * 
     * @validation
     * - rate: Must be between 0.0 and 5.0
     * - user_id: Must be a valid ObjectId string
     * - movie_id: Must be a valid ObjectId string
     * - user_email: Must be a valid email format
     * - movie_title: Required string field
     */
    async createRating(data: Rating): Promise<Rating> {
        const newRate = new RatingModel(data);
        return await newRate.save();
    }

    /**
     * Retrieves a specific rating by user and movie combination
     * @async
     * @method getOneRating
     * @param {string} userID - The user's ObjectId as string
     * @param {string} movieID - The movie's ObjectId as string
     * @returns {Promise<Rating | null>} Promise that resolves to rating document or null if not found
     * 
     * @description
     * Finds a rating document using the unique combination of user_id and movie_id.
     * This is useful for checking if a user has already rated a specific movie
     * or for retrieving the user's existing rating for display/editing purposes.
     * 
     * @example
     * // Check if user already rated this movie
     * const existingRating = await ratingDAO.getOneRating(userId, movieId);
     * if (existingRating) {
     *   console.log(`User rated this movie: ${existingRating.rate} stars`);
     * }
     * 
     * @example
     * // Get user's current rating for editing
     * const userRating = await ratingDAO.getOneRating("64f5a8b4c2d1e9f3a1b2c3d4", "64f5a8b4c2d1e9f3a1b2c3d5");
     */
    async getOneRating(userID: string, movieID: string): Promise<Rating | null> {
        const user_id = new Types.ObjectId(userID);
        const movie_id = new Types.ObjectId(movieID);
        return await RatingModel.findOne({ 'user_id': user_id, 'movie_id': movie_id });
    }

    /**
     * Verifies if a specific rating belongs to a given user (ownership verification)
     * @async
     * @method isMyRating
     * @param {string} ratingID - The rating's document ObjectId as string
     * @param {string} userID - The user's ObjectId as string to verify ownership
     * @returns {Promise<Rating | null>} Promise that resolves to rating document if user owns it, null otherwise
     * 
     * @description
     * Checks if a rating document belongs to a specific user by matching both
     * the rating ID and user ID. This is crucial for security to ensure users
     * can only modify or delete their own ratings.
     * 
     * @example
     * // Verify user owns rating before allowing update
     * const userRating = await ratingDAO.isMyRating(ratingId, userId);
     * if (userRating) {
     *   console.log("User can modify this rating");
     *   await ratingDAO.updateRating(ratingId, newData);
     * } else {
     *   console.log("Access denied - rating belongs to another user");
     * }
     * 
     * @example
     * // Security check before deletion
     * const ownedRating = await ratingDAO.isMyRating("64f5a8b4c2d1e9f3a1b2c3d6", "64f5a8b4c2d1e9f3a1b2c3d4");
     * if (ownedRating) {
     *   await ratingDAO.deleteRating(ratingId);
     * } else {
     *   throw new Error("Unauthorized: Cannot delete another user's rating");
     * }
     * 
     * @security
     * - Essential for preventing unauthorized rating modifications
     * - Should be used before any update or delete operations
     * - Prevents users from modifying ratings they don't own
     * - Helps maintain data integrity and user privacy
     */
    async isMyRating(ratingID: string, userID: string): Promise<Rating | null> {
        const user_id = new Types.ObjectId(userID);
        return await RatingModel.findOne({ '_id': ratingID, 'user_id': user_id });
    }

    /**
     * Retrieves a rating by its unique document ID
     * @async
     * @method getOneRatingByID
     * @param {string} ratingID - The rating's document ObjectId as string
     * @returns {Promise<Rating | null>} Promise that resolves to rating document or null if not found
     * 
     * @description
     * Finds a rating document using its MongoDB _id field.
     * This method is typically used for update and delete operations
     * where you need to verify the rating exists before modifying it.
     * 
     * @example
     * // Verify rating exists before updating
     * const rating = await ratingDAO.getOneRatingByID("64f5a8b4c2d1e9f3a1b2c3d6");
     * if (rating) {
     *   // Rating exists, safe to update
     *   await ratingDAO.updateRating(ratingId, newData);
     * }
     * 
     * @example
     * // Get rating details for display
     * const ratingDetails = await ratingDAO.getOneRatingByID(ratingId);
     */
    async getOneRatingByID(ratingID: string): Promise<Rating | null> {
        return await RatingModel.findById(ratingID);
    }

    /**
     * Retrieves all ratings for a specific movie
     * @async
     * @method getAllRatingsMovie
     * @param {string} movieID - The movie's ObjectId as string
     * @returns {Promise<Rating[]>} Promise that resolves to array of rating documents
     * 
     * @description
     * Finds all rating documents for a specific movie, including user information
     * and individual rating values. Useful for displaying all reviews/ratings
     * for a movie or for detailed analysis of rating patterns.
     * 
     * @example
     * // Get all ratings for a movie to display reviews
     * const allRatings = await ratingDAO.getAllRatingsMovie("64f5a8b4c2d1e9f3a1b2c3d5");
     * allRatings.forEach(rating => {
     *   console.log(`${rating.user_email}: ${rating.rate} stars`);
     * });
     * 
     * @example
     * // Get ratings count for a movie
     * const ratings = await ratingDAO.getAllRatingsMovie(movieId);
     * console.log(`This movie has ${ratings.length} ratings`);
     */
    async getAllRatingsMovie(movieID: string): Promise<Rating[]> {
        const movie_id = new Types.ObjectId(movieID);
        return await RatingModel.find({ 'movie_id': movie_id });
    }

    /**
     * Calculates comprehensive rating statistics for a movie using MongoDB aggregation
     * @async
     * @method getRatingStadistics
     * @param {string} movieID - The movie's ObjectId as string
     * @returns {Promise<RatingStatistics>} Promise that resolves to complete rating statistics
     * 
     * @description
     * Uses MongoDB aggregation pipeline to efficiently calculate:
     * - Total number of ratings
     * - Average rating (rounded to 2 decimal places)
     * - Star distribution count and percentage for each rating level (1-5 stars)
     * 
     * This method is highly optimized for performance, using a single aggregation query
     * instead of multiple database calls. Perfect for displaying rating summaries,
     * creating rating charts, or showing engagement metrics.
     * 
     * @example
     * const stats = await ratingDAO.getRatingStadistics("64f5a8b4c2d1e9f3a1b2c3d5");
     * console.log(`Average: ${stats.averageRating}/5`);
     * console.log(`Total ratings: ${stats.totalRatings}`);
     * console.log(`5 stars: ${stats.starDistribution.fiveStars.count} (${stats.starDistribution.fiveStars.percentage}%)`);
     * 
     * @example
     * // Use for displaying rating breakdown in UI
     * const statistics = await ratingDAO.getRatingStadistics(movieId);
     * const breakdown = statistics.starDistribution;
     * 
     * @returns {RatingStatistics} Object containing:
     * - totalRatings: Total number of ratings
     * - averageRating: Average rating (0.00 to 5.00)
     * - starDistribution: Object with count and percentage for each star level
     * 
     * @starRanges
     * - 5 stars: 4.01 - 5.00
     * - 4 stars: 3.01 - 4.00
     * - 3 stars: 2.01 - 3.00
     * - 2 stars: 1.01 - 2.00
     * - 1 star:  0.00 - 1.00
     */
    async getRatingStadistics(movieID: string): Promise<RatingStatistics> {
        const movie_id = new Types.ObjectId(movieID);

        const aggregationResult = await RatingModel.aggregate([
            // Match ratings for the specific movie
            { $match: { movie_id: movie_id } },

            // Group and calculate statistics
            {
                $group: {
                    _id: null,
                    totalRatings: { $sum: 1 },
                    averageRating: { $avg: "$rate" },
                    fiveStars: {
                        $sum: {
                            $cond: [
                                { $and: [{ $gt: ["$rate", 4.0] }, { $lte: ["$rate", 5.0] }] },
                                1,
                                0
                            ]
                        }
                    },
                    fourStars: {
                        $sum: {
                            $cond: [
                                { $and: [{ $gt: ["$rate", 3.0] }, { $lte: ["$rate", 4.0] }] },
                                1,
                                0
                            ]
                        }
                    },
                    threeStars: {
                        $sum: {
                            $cond: [
                                { $and: [{ $gt: ["$rate", 2.0] }, { $lte: ["$rate", 3.0] }] },
                                1,
                                0
                            ]
                        }
                    },
                    twoStars: {
                        $sum: {
                            $cond: [
                                { $and: [{ $gt: ["$rate", 1.0] }, { $lte: ["$rate", 2.0] }] },
                                1,
                                0
                            ]
                        }
                    },
                    oneStar: {
                        $sum: {
                            $cond: [
                                { $and: [{ $gte: ["$rate", 0.0] }, { $lte: ["$rate", 1.0] }] },
                                1,
                                0
                            ]
                        }
                    }
                }
            }
        ]);

        // If no ratings exist, return empty statistics
        if (!aggregationResult || aggregationResult.length === 0) {
            return {
                totalRatings: 0,
                averageRating: 0,
                starDistribution: {
                    fiveStars: { count: 0, percentage: 0 },
                    fourStars: { count: 0, percentage: 0 },
                    threeStars: { count: 0, percentage: 0 },
                    twoStars: { count: 0, percentage: 0 },
                    oneStar: { count: 0, percentage: 0 }
                }
            };
        }

        const stats = aggregationResult[0];
        const totalRatings = stats.totalRatings;

        // Round average to 2 decimal places
        const averageRating = parseFloat(stats.averageRating.toFixed(2));

        // Calculate percentages (rounded to 2 decimal places)
        const fiveStarPercentage = parseFloat(((stats.fiveStars / totalRatings) * 100).toFixed(2));
        const fourStarPercentage = parseFloat(((stats.fourStars / totalRatings) * 100).toFixed(2));
        const threeStarPercentage = parseFloat(((stats.threeStars / totalRatings) * 100).toFixed(2));
        const twoStarPercentage = parseFloat(((stats.twoStars / totalRatings) * 100).toFixed(2));
        const oneStarPercentage = parseFloat(((stats.oneStar / totalRatings) * 100).toFixed(2));

        return {
            totalRatings,
            averageRating,
            starDistribution: {
                fiveStars: {
                    count: stats.fiveStars,
                    percentage: fiveStarPercentage
                },
                fourStars: {
                    count: stats.fourStars,
                    percentage: fourStarPercentage
                },
                threeStars: {
                    count: stats.threeStars,
                    percentage: threeStarPercentage
                },
                twoStars: {
                    count: stats.twoStars,
                    percentage: twoStarPercentage
                },
                oneStar: {
                    count: stats.oneStar,
                    percentage: oneStarPercentage
                }
            }
        };
    }

    /**
     * Retrieves all ratings made by a specific user
     * @async
     * @method getAllRatingsUser
     * @param {string} userID - The user's ObjectId as string
     * @returns {Promise<Rating[]>} Promise that resolves to array of user's rating documents
     * 
     * @description
     * Finds all ratings created by a specific user across all movies.
     * Useful for displaying user's rating history, calculating user's average rating,
     * or showing personalized statistics in user profiles.
     * 
     * @example
     * // Get user's rating history for profile page
     * const userRatings = await ratingDAO.getAllRatingsUser("64f5a8b4c2d1e9f3a1b2c3d4");
     * console.log(`User has rated ${userRatings.length} movies`);
     * 
     * @example
     * // Calculate user's average rating across all movies
     * const ratings = await ratingDAO.getAllRatingsUser(userId);
     * const avgRating = ratings.reduce((sum, r) => sum + r.rate, 0) / ratings.length;
     * 
     * @example
     * // Display user's recent ratings
     * const userRatings = await ratingDAO.getAllRatingsUser(userId);
     * userRatings.forEach(rating => {
     *   console.log(`${rating.movie_title}: ${rating.rate} stars`);
     * });
     */
    async getAllRatingsUser(userID: string): Promise<Rating[]> {
        const user_id = new Types.ObjectId(userID);
        return await RatingModel.find({ 'user_id': user_id });
    }

    /**
     * Updates an existing rating with new data
     * @async
     * @method updateRating
     * @param {string} ratingID - The rating's document ObjectId as string
     * @param {Partial<Rating>} newData - Object containing fields to update
     * @returns {Promise<Rating | null>} Promise that resolves to updated rating document or null if not found
     * 
     * @description
     * Updates an existing rating document with the provided data.
     * Commonly used when users want to change their rating for a movie.
     * Validates the new data against the rating schema before saving.
     * 
     * @example
     * // User updates their rating from 3 to 5 stars
     * const updatedRating = await ratingDAO.updateRating(ratingId, {
     *   rate: 5.0
     * });
     * 
     * @example
     * // Update multiple fields
     * const updated = await ratingDAO.updateRating(ratingId, {
     *   rate: 4.5,
     *   user_email: "newemail@example.com"
     * });
     * 
     * @validation
     * - rate: Must be between 0.0 and 5.0 if provided
     * - Runs mongoose schema validators on all updated fields
     */
    async updateRating(ratingID: string, newData: Partial<Rating>): Promise<Rating | null> {
        return await RatingModel.findByIdAndUpdate(ratingID, newData, { new: true, runValidators: true });
    }

    /**
     * Permanently deletes a rating from the database
     * @async
     * @method deleteRating
     * @param {string} ratingID - The rating's document ObjectId as string
     * @returns {Promise<void>} Promise that resolves when deletion is complete
     * 
     * @description
     * Permanently removes a rating document from the database.
     * This operation cannot be undone. Typically used when users want to
     * remove their rating for a movie or when cleaning up invalid data.
     * 
     * @example
     * // User removes their rating for a movie
     * await ratingDAO.deleteRating("64f5a8b4c2d1e9f3a1b2c3d6");
     * console.log("Rating deleted successfully");
     * 
     * @example
     * // Verify rating exists before deleting
     * const rating = await ratingDAO.getOneRatingByID(ratingId);
     * if (rating) {
     *   await ratingDAO.deleteRating(ratingId);
     * }
     */
    async deleteRating(ratingID: string): Promise<void> {
        await RatingModel.findByIdAndDelete(ratingID);
    }
}