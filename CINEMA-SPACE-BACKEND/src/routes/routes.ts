/**
 * @fileoverview Main routes configuration and router setup
 * @module MainRoutes
 * @requires express
 * @requires ./user-routes
 * @requires ./movie-routes
 * @requires ./favorite-routes
 * @author 2D3J Web Development
 */

import express from "express";
const userRouter = require('./user-routes');
const movieRouter = require('./movie-routes');
const favoriteRouter = require('./favorite-routes');
const commentRouter = require('./comment-routes');
const ratingRouter = require('./rating-routes');

const router = express.Router();

router.use("/api/users", userRouter);
router.use("/api/movies", movieRouter);
router.use("/api/favorites", favoriteRouter);
router.use("/api/comments", commentRouter);
router.use("/api/ratings", ratingRouter);

module.exports = router;