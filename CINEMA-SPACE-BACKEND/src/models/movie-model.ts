/**
 * @fileoverview Mongoose model definition for Movie entity
 * @module MovieModel
 * @requires mongoose
 * @requires ../types/movie
 * @author 2D3J Web Development
 */

import { Schema, model, Document } from 'mongoose';
import { Movie } from '../types/movie';

interface MovieDocument extends Omit<Movie, 'id'>, Document { }

const MovieSchema = new Schema(
    {
        title: { type: String, required: true, maxLength: 50 },
        description: { type: String, required: true, maxLength: 500 },
        genres: { type: [String], required: true},
        tags: { type: [String], required: true},
        directors: { type: [String], required: true},
        actors: { type: [String], required: true},
        duration: { type: Number, required: true },
        releaseDate: { type: Date, required: true },
        rating: { type: Number, required: true, min: 0.0, max: 5.0 },
        poster: {
            posterURL: { type: String, default: 'https://res.cloudinary.com/dsyxsanls/image/upload/v1759892462/avatar_ssewb4.jpg' },
            posterID: { type: String, default: 'avatar_ssewb4' }
        },
        film: {
            filmURL: { type: String, default: 'https://res.cloudinary.com/dsyxsanls/video/upload/v1759892410/aang-meditando_y7osmc.mp4' },
            filmID: { type: String, default: 'aang-meditando_y7osmc' }
        },
        subtitle: {
            spanish: { type: String },
            english: { type: String }
        }
    },
    {
        timestamps: true, // create createdAt and updatedAt fields automatically
    }
);

export const MovieModel = model<MovieDocument>('Movie', MovieSchema);