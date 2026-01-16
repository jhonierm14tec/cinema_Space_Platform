/**
 * @fileoverview TypeScript type definitions for Rating
 * @module RatingTypes
 * @author 2D3J Web Development
 */

export interface Rating {
    id?: string;
    user_id: string;
    movie_id: string;
    user_email: string;
    movie_title: string;
    rate: number;
}

export interface RatingStatistics {
    totalRatings: number;
    averageRating: number;
    starDistribution: {
        fiveStars: StarCount;
        fourStars: StarCount;
        threeStars: StarCount;
        twoStars: StarCount;
        oneStar: StarCount;
    };
}

export interface StarCount {
    count: number;
    percentage: number;
}