/**
 * @fileoverview Data Access Object for Favorite entity database operations
 * @module FavoriteDAO
 * @requires mongoose
 * @requires ../models/favorite-model
 * @requires ../types/favorites
 * @author 2D3J Web Development
 */

import { Types } from 'mongoose'
import { FavoriteModel } from "../models/favorite-model"
import { Favorite } from "../types/favorites";

/**
 * Data Access Object for Favorite entity database operations
 * @class FavoriteDAO
 * @description Handles all database operations for user movie favorites
 */
export class FavoriteDAO {
    /**
     * Create a new favorite relationship between user and movie
     * @async
     * @method createFavorite
     * @param {Favorite} data - The favorite data containing user_id and movie_id
     * @returns {Promise<Favorite>} The created favorite document
     * @throws {Error} If validation fails or database error occurs
     * 
     * @example
     * const favoriteData = {
     *   user_id: "64f5a8b4c2d1e9f3a1b2c3d4",
     *   movie_id: "64f5a8b4c2d1e9f3a1b2c3d5"
     * };
     * const newFavorite = await favoriteDAO.createFavorite(favoriteData);
     */
    async createFavorite(data: Favorite): Promise<Favorite> {
        const favorite = new FavoriteModel(data);
        return await favorite.save()
    }

    /**
     * Retrieve all favorite movies for a specific user
     * @async
     * @method getAllFavoritesUser
     * @param {string} userID - User's id
     * @returns {Promise<Favorite[]>} Array of user's favorite movies
     * @throws {Error} If database query fails
     * 
     * @example
     * const userFavorites = await favoriteDAO.getAllFavoritesUser(userId);
     * console.log(`User has ${userFavorites.length} favorite movies`);
     */
    async getAllFavoritesUser(userID: string): Promise<Favorite[]> {
        const user_id = new Types.ObjectId(userID);
        return await FavoriteModel.find({ 'user_id': user_id }).select('movie_id');
    }

    /**
     * Check if a specific movie is favorited by a user
     * @async
     * @method getOneFavorite
     * @param {string} userID - User's id
     * @param {string} movieID - Movie's id
     * @returns {Promise<Favorite | null>} Favorite document if found, null otherwise
     * @throws {Error} If database query fails
     * 
     * @example
     * const favorite = await favoriteDAO.getOneFavorite(userId, movieId);
     * if (favorite) {
     *   console.log('Movie is in user favorites');
     * } else {
     *   console.log('Movie is not favorited by user');
     * }
     */
    async getOneFavorite(userID: string, movieID: string): Promise<Favorite | null> {
        const user_id = new Types.ObjectId(userID);
        const movie_id = new Types.ObjectId(movieID);
        return await FavoriteModel.findOne({ 'user_id': user_id, 'movie_id': movie_id });
    }

    /**
     * Remove a movie from user's favorites
     * @async
     * @method deleteOneFavorite
     * @param {Types.ObjectId} userID - User's MongoDB ObjectId
     * @param {Types.ObjectId} movieID - Movie's MongoDB ObjectId
     * @returns {Promise<void>} Resolves when favorite is successfully deleted
     * @throws {Error} If database deletion fails
     * 
     * @example
     * await favoriteDAO.deleteOneFavorite(userId, movieId);
     * console.log('Movie removed from favorites');
     */
    async deleteOneFavorite(userID: Types.ObjectId, movieID: Types.ObjectId): Promise<void> {
        await FavoriteModel.findOneAndDelete(({ 'user_id': userID, 'movie_id': movieID }));
    }
}