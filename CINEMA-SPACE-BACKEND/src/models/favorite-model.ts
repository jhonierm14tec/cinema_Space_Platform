/**
 * @fileoverview Mongoose model definition for Favorite entity
 * @module FavoriteModel
 * @requires mongoose
 * @requires ../types/favorites
 * @author 2D3J Web Development
 */

import { Schema, model, Document, Types } from "mongoose";
import { Favorite } from "../types/favorites";

interface FavoriteDocument extends Omit<Favorite, 'id'>, Document { }

const FavoriteSchema = new Schema(
    {
        movie_id: {type: Types.ObjectId, required: true},
        user_id: {type: Types.ObjectId, required: true}
    },
    {
        timestamps: true, // create createdAt and updatedAt fields automatically
    }
);

export const FavoriteModel = model<FavoriteDocument>('Favorite', FavoriteSchema);
