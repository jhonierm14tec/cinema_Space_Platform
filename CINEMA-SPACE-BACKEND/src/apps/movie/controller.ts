/**
 * @fileoverview Movie controller handling HTTP requests and business logic
 * @module MovieController
 * @requires express
 * @requires ../../models/movie-model
 * @requires ../../dao/movie-dao
 * @author 2D3J Web Development
 */

import { Request, Response } from 'express';
import { MovieDAO } from '../../dao/movie-dao';
import CloudinaryService from '../../config/cloudinary';

const movieDAO = new MovieDAO();
const genres = ["Acción", "Animación", "Aventura", "Ciencia Ficción", "Comedia", "Crimen", "Drama", "Familiar", "Fantasía", "Suspenso", "Terror", "Infantil", "Romance", "Deporte"];

/**
 * Movie controller for handling HTTP requests and business logic
 * @class MovieController
 */
export class MovieController {
    /**
     * Creates a new movie
     * @async
     * @method createMovie
     * @param {Request} req - Express request object with movie data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * @throws {Error} If validation fails or database error occurs
     * 
     * @example
     * Request body:
     * {
     *   "title": "The Matrix",
     *   "director": "The Wachowskis",
     *   "genres": ["Acción", "Ciencia Ficción"],
     *   "releaseDate": "1999-03-31",
     *   "duration": 136,
     *   "rating": 8.7,
     *   "poster": "https://example.com/poster.jpg"
     * }
     * 
     * Success Response (201):
     * {
     *   "success": true,
     *   "message": "Movie created successfully",
     *   "data": {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "title": "The Matrix",
     *     "director": "The Wachowskis",
     *     ...
     *   }
     * }
     */
    async createMovie(req: Request, res: Response): Promise<void> {
        try {
            const movieData = req.body;
            const newMovie = await movieDAO.createMovie(movieData);

            res.status(201).json({
                success: true,
                message: 'Movie created successfully',
                data: newMovie
            });
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all movies from the database
     * @async
     * @method getAllMovies
     * @param {Request} req - Express request object
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Success Response (200):
     * {
     *   "success": true,
     *   "message": "Movies retrieved successfully",
     *   "data": [
     *     {
     *       "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *       "title": "The Matrix",
     *       "director": "The Wachowskis",
     *       "genres": ["Acción", "Ciencia Ficción"],
     *       ...
     *     },
     *     ...
     *   ]
     * }
     */
    async getAllMovies(req: Request, res: Response): Promise<void> {
        try {
            const movies = await movieDAO.getAllMovies();
            res.status(200).json({ success: true, message: 'Movies retrieved successfully', data: movies });
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all info of one movie in the database
     * @async
     * @method getMovie
     * @param {Request} req - Express request object
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Success Response (200):
     * {
     *    "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *    "title": "The Matrix",
     *    "director": "The Wachowskis",
     *    "genres": ["Acción", "Ciencia Ficción"],
     *    ...
     * }
     */
    async getMovie(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            if (!id) {
                res.status(400).json({ error: "Id of the movie missing on the route" });
                return;
            }
            const movie = await movieDAO.getOneMovie(id);
            res.status(200).json(movie);
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all movies grouped by genre
     * @async
     * @method getAllMoviesByGenre
     * @param {Request} req - Express request object
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description This method fetches movies for each predefined genre and returns them grouped by genre.
     * Each genre contains an array of movies with selected fields: title, poster, rating, releaseDate, duration
     * 
     * @example
     * Success Response (200):
     * {
     *   "Acción": [
     *     {
     *       "title": "The Matrix",
     *       "poster": "https://example.com/poster.jpg",
     *       "rating": 8.7,
     *       "releaseDate": "1999-03-31",
     *       "duration": 136
     *     },
     *     ...
     *   ],
     *   "Comedia": [
     *     {
     *       "title": "The Grand Budapest Hotel",
     *       "poster": "https://example.com/poster2.jpg",
     *       "rating": 8.1,
     *       ...
     *     }
     *   ],
     *   ...
     * }
     */
    async getAllMoviesByGenre(req: Request, res: Response): Promise<void> {
        try {
            const moviesByGenre: Record<string, any[]> = {};

            for (const genre of genres) {
                const movies = await movieDAO.getMoviesByGenre(genre);
                moviesByGenre[genre] = movies;
            }

            res.status(200).json(moviesByGenre);

        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves best rated movies (rating >= 4.0)
     * @async
     * @method getBestMovies
     * @param {Request} req - Express request object
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Fetches movies with a minimum rating of 4.0 stars
     * Returns only selected fields: title, poster, rating, releaseDate, duration
     * 
     * @example
     * Success Response (200):
     * {
     *   "message": "Success fetching movies with rating more than 4.0",
     *   "movies": [
     *     {
     *       "title": "The Shawshank Redemption",
     *       "poster": "https://example.com/poster.jpg",
     *       "rating": 4.9,
     *       "releaseDate": "1994-09-23",
     *       "duration": 142
     *     },
     *     {
     *       "title": "The Godfather",
     *       "poster": "https://example.com/poster2.jpg",
     *       "rating": 4.7,
     *       "releaseDate": "1972-03-24",
     *       "duration": 175
     *     },
     *     ...
     *   ]
     * }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @note Rating threshold is hardcoded to 4.0
     * @note Consider making the rating threshold configurable via query parameter
     */
    async getBestMovies(req: Request, res: Response): Promise<void> {
        try {
            const rate = 4.0
            const movies = await movieDAO.getMoviesByRating(rate);
            res.status(200).json({ message: `Success fetching movies with rating more than ${rate}`, movies })
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Updates movie data (excluding poster and film files)
     * @async
     * @method updateMovie
     * @param {Request} req - Express request object with movie ID in params and update data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request params: { id: "64f5a8b4c2d1e9f3a1b2c3d4" }
     * Request body:
     * {
     *   "title": "The Matrix Reloaded",
     *   "rating": 7.2,
     *   "synopsis": "Updated synopsis..."
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "Movie updated successfully",
     *   "updatedMovie": {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "title": "The Matrix Reloaded",
     *     "rating": 7.2,
     *     ...
     *   }
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "Id in the route is missing"
     * }
     */
    async updateMovie(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            if (!id) {
                res.status(400).json({ message: 'Id in the route is missing' });
                return;
            }

            const newData = req.body;
            const updatedMovie = await movieDAO.updateMovie(id, newData);

            res.status(200).json({ message: 'Movie updated successfully', updatedMovie });
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Uploads or updates a movie poster image
     * @async
     * @method uploadPoster
     * @param {Request} req - Express request object with movie ID in params and file in multipart/form-data
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Handles poster image upload to Cloudinary with automatic:
     * - Validation of movie ID and file presence
     * - Deletion of old poster (unless it's the default: avatar_ssewb4)
     * - Update of database with new poster URL and public ID
     * - Image transformations: 500x750px, quality auto:good, webp format
     * 
     * @example
     * Request params: { id: "64f5a8b4c2d1e9f3a1b2c3d4" }
     * Request file: poster (multipart/form-data)
     * 
     * Success Response (200):
     * {
     *   "message": "Poster uploaded successfully",
     *   "movie": {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "title": "The Matrix",
     *     "poster": {
     *       "posterURL": "https://res.cloudinary.com/.../poster_xyz.webp",
     *       "posterID": "CINEMA_SPACE/POSTERS/poster_xyz"
     *     },
     *     ...
     *   }
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "No file uploaded"
     * }
     * 
     * Error Response (404):
     * {
     *   "message": "Movie not found"
     * }
     * 
     * Error Response (500):
     * {
     *   "success": false,
     *   "message": "Internal server error",
     *   "error": "Error message"
     * }
     * 
     * @note Requires Cloudinary middleware: CloudinaryService.getPosterUploader()
     * @note Max file size: 10MB
     * @note Allowed formats: JPG, JPEG, PNG, WEBP
     * @note Storage folder: CINEMA_SPACE/POSTERS
     */
    async uploadPoster(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;

            if (!id) {
                res.status(400).json({ message: 'Id in the route is missing' });
                return;
            }

            if (!req.file) {
                res.status(400).json({ message: 'No file uploaded' });
                return;
            }

            // Get the movie to check old poster
            const movie = await movieDAO.getOneMovie(id);
            if (!movie) {
                res.status(404).json({ message: 'Movie not found' });
                return;
            }

            const file = req.file as any;
            const newPosterURL = file.path;
            const newPosterID = file.filename;

            // Delete old poster from Cloudinary if it's not the default
            const defaultPosterID = 'avatar_ssewb4';
            if (movie.poster.posterID && movie.poster.posterID !== defaultPosterID) {
                try {
                    await CloudinaryService.deleteFile(movie.poster.posterID, 'image');
                } catch (deleteError) {
                    console.error('Error deleting old poster:', deleteError);
                    // Continue even if deletion fails
                }
            }

            // Update movie with new poster
            const updatedMovie = await movieDAO.updateMovie(id, {
                poster: {
                    posterURL: newPosterURL,
                    posterID: newPosterID
                }
            });

            res.status(200).json({ message: 'Poster uploaded successfully', movie: updatedMovie });
        } catch (error) {
            console.error('Error uploading poster:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Uploads or updates a movie film file (MP4 video)
     * @async
     * @method uploadFilm
     * @param {Request} req - Express request object with movie ID in params and file in multipart/form-data
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Handles film video upload to Cloudinary with automatic:
     * - Validation of movie ID and file presence
     * - Deletion of old film (unless it's the default: aang-meditando_y7osmc)
     * - Update of database with new film URL and public ID
     * - Async processing for large video files (eager_async: true)
     * 
     * @example
     * Request params: { id: "64f5a8b4c2d1e9f3a1b2c3d4" }
     * Request file: film (multipart/form-data)
     * 
     * Success Response (200):
     * {
     *   "message": "Film uploaded successfully",
     *   "movie": {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "title": "The Matrix",
     *     "film": {
     *       "filmURL": "https://res.cloudinary.com/.../film_xyz.mp4",
     *       "filmID": "CINEMA_SPACE/FILMS/film_xyz"
     *     },
     *     ...
     *   }
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "No file uploaded"
     * }
     * 
     * Error Response (404):
     * {
     *   "message": "Movie not found"
     * }
     * 
     * Error Response (500):
     * {
     *   "success": false,
     *   "message": "Internal server error",
     *   "error": "Error message"
     * }
     * 
     * @note Requires Cloudinary middleware: CloudinaryService.getFilmUploader()
     * @note Max file size: 500MB
     * @note Allowed formats: MP4 only
     * @note Storage folder: CINEMA_SPACE/FILMS
     * @note Uses eager_async to prevent timeout on large videos
     */
    async uploadFilm(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;

            if (!id) {
                res.status(400).json({ message: 'Id in the route is missing' });
                return;
            }

            if (!req.file) {
                res.status(400).json({ message: 'No file uploaded' });
                return;
            }

            // Get the movie to check old film
            const movie = await movieDAO.getOneMovie(id);
            if (!movie) {
                res.status(404).json({ message: 'Movie not found' });
                return;
            }

            const file = req.file as any;
            const newFilmURL = file.path;
            const newFilmID = file.filename;

            // Delete old film from Cloudinary if it's not the default
            const defaultFilmID = 'aang-meditando_y7osmc';
            if (movie.film.filmID && movie.film.filmID !== defaultFilmID) {
                try {
                    await CloudinaryService.deleteFile(movie.film.filmID, 'video');
                } catch (deleteError) {
                    console.error('Error deleting old film:', deleteError);
                    // Continue even if deletion fails
                }
            }

            // Update movie with new film
            const updatedMovie = await movieDAO.updateMovie(id, {
                film: {
                    filmURL: newFilmURL,
                    filmID: newFilmID
                }
            });

            res.status(200).json({ message: 'Film uploaded successfully', movie: updatedMovie });
        } catch (error) {
            console.error('Error uploading film:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Deletes a movie by ID
     * @async
     * @method deleteMovie
     * @param {Request} req - Express request object with movie ID in params
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request params: { id: "64f5a8b4c2d1e9f3a1b2c3d4" }
     * 
     * Success Response (200):
     * {
     *   "message": "Movie deleted successfully"
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "Id in the route is missing"
     * }
     * 
     * Error Response (500):
     * Server error object
     * 
     * @note This does not automatically delete associated files from Cloudinary
     * @note Consider implementing cleanup of poster and film files before deletion
     */
    async deleteMovie(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            if (!id) {
                res.status(400).json({ message: 'Id in the route is missing' });
                return;
            }

            await movieDAO.deleteMovie(id);
            res.status(200).json({ message: "Movie deleted successfully" });

        } catch (error) {
            res.status(500).send(error);
        }
    }
}