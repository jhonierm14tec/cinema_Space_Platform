/**
 * @fileoverview Mongoose model definition for Rating entity
 * @module RatinModel
 * @requires mongoose
 * @requires ../types/rating
 * @author 2D3J Web Development
 */

import { Schema, model, Document, Types } from "mongoose";
import { Rating } from "../types/rating";

interface RatingDocument extends Omit<Rating, 'id'>, Document { }

const RatingSchema = new Schema(
    {
        user_id: {type: Types.ObjectId, required: true},
        movie_id: {type: Types.ObjectId, required: true},
        user_email: {type: String, required: true},
        movie_title: {type: String, required: true},
        rate: {type: Number, required: true, min: 0.0, max: 5.0}
    },
    {
        timestamps: true
    }
)

export const RatingModel = model<RatingDocument>('Rating', RatingSchema);