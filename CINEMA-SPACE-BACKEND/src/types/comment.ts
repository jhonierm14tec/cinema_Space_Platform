/**
 * @fileoverview TypeScript type definitions for Comments
 * @module CommentTypes
 * @author 2D3J Web Development
 */

export interface Comment {
    id?: string;
    user_id: string;
    movie_id: string;
    user_email: string;
    movie_title: string;
    comment: string;
}