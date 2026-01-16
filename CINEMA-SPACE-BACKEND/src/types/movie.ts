/**
 * @fileoverview TypeScript type definitions for Movie
 * @module MovieTypes
 * @author 2D3J Web Development
 */

export interface Movie {
    id?: string;
    title: string;
    description: string;
    genres: string[];
    tags: string[];
    directors: string[];
    actors: string[];
    duration: number;
    releaseDate: Date;
    rating: number;
    poster: {
        posterURL: string;
        posterID: string;
    };
    film: {
        filmURL: string;
        filmID: string;
    };
}