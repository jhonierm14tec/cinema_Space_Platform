/**
 * @fileoverview Express routes configuration for Movie endpoints
 * @module MovieRoutes
 * @requires express
 * @requires ../apps/movie/controller
 * @requires ../config/cloudinary
 * @author 2D3J Web Development
 */

import express from "express";
import { MovieController } from "../apps/movie/controller";
import CloudinaryService from "../config/cloudinary";
import { handleMulterError } from "../middlewares/multer-error";

const movieController = new MovieController();
const router = express.Router();

/**
 * @route POST /api/movies/create
 * @description Create a new movie
 * @access Public
 * @requestBody {Object} Movie data including title, director, genres, etc.
 * @responseBody {Object} Created movie object with success message
 */
router.post('/create', movieController.createMovie);

/**
 * @route GET /api/movies/catalog
 * @description Get all movies in the catalog
 * @access Public
 * @responseBody {Array} Array of all movies with complete information
 */
router.get('/catalog', movieController.getAllMovies);

/**
 * @route GET /api/movies/catalog-genres
 * @description Get all movies grouped by genre
 * @access Public
 * @responseBody {Object} Object with genre names as keys and arrays of movies as values
 * @returns {200} Movies grouped by genre
 * @returns {500} Server error
 * @note Each movie in the response contains only: title, poster, rating, releaseDate, duration
 * @note Genres: Acción, Animación, Aventura, Ciencia Ficción, Comedia, Crimen, Drama, Familiar, Fantasía, Suspenso, Terror, Infantil, Romance, Deporte
 */
router.get('/catalog-genres', movieController.getAllMoviesByGenre);

/**
 * @route GET /api/movies/catalog-rating
 * @description Get best rated movies (rating >= 4.0)
 * @access Public
 * @responseBody {Object} Object with message and array of top-rated movies
 * @returns {200} Best rated movies retrieved successfully
 * @returns {500} Server error
 * @note Returns movies with only: title, poster, rating, releaseDate, duration
 * @note Rating threshold is hardcoded to 4.0
 */
router.get('/catalog-rating', movieController.getBestMovies);

/**
 * @route GET /api/movies/:id
 * @description Get all the info of one movie
 * @access Public
 * @responseBody {Array} Array of information of one movie
 */
router.get('/:id', movieController.getMovie);

/**
 * @route PUT /api/movies/update-data/:id
 * @description Update movie data (excluding poster and film)
 * @access Public
 * @param {string} id - Movie ID in URL parameters
 * @requestBody {Object} Movie data fields to update (title, director, genres, etc.)
 * @responseBody {Object} Updated movie object with success message
 * @returns {200} Movie updated successfully
 * @returns {400} Missing ID in route
 * @returns {500} Server error
 */
router.put('/update-data/:id', movieController.updateMovie);

/**
 * @route PUT /api/movies/update-poster/:id
 * @description Upload/Update movie poster image
 * @access Public
 * @param {string} id - Movie ID in URL parameters
 * @requestBody {File} poster - Image file (JPG, PNG, WEBP) max 10MB
 * @middleware CloudinaryService.getPosterUploader() - Handles file upload to Cloudinary
 * @middleware handleMulterError - Catches and formats Multer upload errors
 * @responseBody {Object} Updated movie with new poster URL and ID
 * @returns {200} Poster uploaded successfully
 * @returns {400} Missing ID or no file uploaded
 * @returns {404} Movie not found
 * @returns {500} Server error
 * @note Automatically deletes old poster from Cloudinary (unless it's default: avatar_ssewb4)
 * @note Transformations applied: 500x750px, quality auto:good, webp format
 */
router.put('/update-poster/:id', CloudinaryService.getPosterUploader().single('poster'), handleMulterError, movieController.uploadPoster);

/**
 * @route PUT /api/movies/update-film/:id
 * @description Upload/Update movie film file
 * @access Public
 * @param {string} id - Movie ID in URL parameters
 * @requestBody {File} film - MP4 video file max 500MB
 * @middleware CloudinaryService.getFilmUploader() - Handles video upload to Cloudinary
 * @middleware handleMulterError - Catches and formats Multer upload errors
 * @responseBody {Object} Updated movie with new film URL and ID
 * @returns {200} Film uploaded successfully
 * @returns {400} Missing ID or no file uploaded
 * @returns {404} Movie not found
 * @returns {500} Server error
 * @note Automatically deletes old film from Cloudinary (unless it's default: aang-meditando_y7osmc)
 * @note Uses eager_async for background processing of large videos
 */
router.put('/update-film/:id', CloudinaryService.getFilmUploader().single('film'), handleMulterError, movieController.uploadFilm);

/**
 * @route DELETE /api/movies/:id
 * @description Delete a movie by ID
 * @access Public
 * @param {string} id - Movie ID in URL parameters
 * @responseBody {Object} Success message confirming deletion
 * @returns {200} Movie deleted successfully
 * @returns {400} Missing ID in route
 * @returns {500} Server error
 */
router.delete('/:id', movieController.deleteMovie);

module.exports = router;