/**
 * @fileoverview Data Access Object for Movie entity database operations
 * @module MovieDAO
 * @requires ../models/movie-model
 * @requires ../types/movie
 * @author 2D3J Web Development
 */

import { MovieModel } from "../models/movie-model";
import { Movie } from "../types/movie";

/**
 * Data Access Object for Movie entity database operations
 * @class MovieDAO
 */
export class MovieDAO {
    /**
     * Create a new movie in the database
     * @async
     * @method createMovie
     * @param {Movie} data - The movie data to create
     * @returns {Promise<Movie>} The created movie
     * @throws {Error} If validation fails or database error occurs
     * @example
     * const movieData = {
     *   title: "The Matrix",
     *   director: "The Wachowskis",
     *   genres: ["Action", "Sci-Fi"],
     *   releaseDate: new Date("1999-03-31")
     * };
     * const newMovie = await movieDAO.createMovie(movieData);
     */
    async createMovie(data: Movie): Promise<Movie> {
        const movie = new MovieModel(data);
        return await movie.save();
    }

    /**
     * Retrieve all movies from the database
     * @async
     * @method getAllMovies
     * @returns {Promise<Movie[]>} Array of all movies
     * @example
     * const allMovies = await movieDAO.getAllMovies();
     */
    async getAllMovies(): Promise<Movie[]> {
        return await MovieModel.find();
    }

    /**
     * Retrieve a single movie by ID
     * @async
     * @method getOneMovie
     * @param {string} movieID - Movie's MongoDB ID
     * @returns {Promise<Movie | null>} Movie if found, null otherwise
     * @example
     * const movie = await movieDAO.getOneMovie("64f5a8b4c2d1e9f3a1b2c3d4");
     */
    async getOneMovie(movieID: string): Promise<Movie | null> {
        return await MovieModel.findById(movieID);
    }

    /**
     * Retrieve movies filtered by genre
     * @async
     * @method getMoviesByGenre
     * @param {string} genre - Genre to filter by
     * @returns {Promise<Movie[]>} Array of movies matching the genre with selected fields
     * @description Returns movies containing the specified genre with only essential display fields
     * @example
     * const actionMovies = await movieDAO.getMoviesByGenre("Action");
     * // Returns movies with only: title, poster, rating, releaseDate, duration
     */
    async getMoviesByGenre(genre: string): Promise<Movie[]> {
        return await MovieModel.find( { genres: { $in: [genre] } } ).select( 'title poster rating releaseDate duration' );
    }

    /**
     * Retrieve movies filtered by minimum rating
     * @async
     * @method getMoviesByRating
     * @param {number} rate - Minimum rating threshold (inclusive)
     * @returns {Promise<Movie[]>} Array of movies with rating greater than or equal to the threshold
     * @description Returns movies with rating >= specified value with only essential display fields
     * @example
     * const topRatedMovies = await movieDAO.getMoviesByRating(4.0);
     * // Returns movies with rating >= 4.0
     * // Returns movies with only: title, poster, rating, releaseDate, duration
     */
    async getMoviesByRating(rate: number): Promise<Movie[]> {
        return await MovieModel.find( { rating: { $gte: rate } } ).select( 'title poster rating releaseDate duration' );
    }

    /**
     * Update a movie's information
     * @async
     * @method updateMovie
     * @param {string} movieID - Movie's MongoDB ID
     * @param {Partial<Movie>} newData - Fields to update
     * @returns {Promise<Movie | null>} Updated movie or null if not found
     * @throws {Error} If validation fails
     * @example
     * const updatedMovie = await movieDAO.updateMovie("64f5a8b4c2d1e9f3a1b2c3d4", {
     *   title: "Updated Title",
     *   rating: 8.5
     * });
     */
    async updateMovie(movieID: string, newData: Partial<Movie>): Promise<Movie | null> {
        return await MovieModel.findByIdAndUpdate(movieID, newData, { new: true, runValidators: true });
    }

    /**
     * Delete a movie from the database
     * @async
     * @method deleteMovie
     * @param {string} movieID - Movie's MongoDB ID
     * @returns {Promise<void>}
     * @example
     * await movieDAO.deleteMovie("64f5a8b4c2d1e9f3a1b2c3d4");
     */
    async deleteMovie(movieID: string): Promise<void> {
        await MovieModel.findByIdAndDelete(movieID);
    }
}