/**
 * @fileoverview Mongoose model definition for Comment entity
 * @module CommentModel
 * @requires mongoose
 * @requires ../types/comment
 * @author 2D3J Web Development
 */

import { Schema, model, Types, Document } from "mongoose";
import { Comment } from "../types/comment";

interface CommentDocument extends Omit<Comment, 'id'>, Document { }

const CommentSchema = new Schema(
    {
        user_id: {type: Types.ObjectId, required: true},
        movie_id: {type: Types.ObjectId, required: true},
        user_email: {type: String, required: true},
        movie_title: {type: String, required: true},
        comment: {type: String, required: true, maxLength: 1000}
    },
    {
        timestamps: true // create createdAt and updatedAt fields automatically
    }
)

export const CommentModel = model<CommentDocument>('Comment', CommentSchema);