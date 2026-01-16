/**
 * @fileoverview TypeScript type definitions for User
 * @module UserTypes
 * @author 2D3J Web Development
 */

export interface User {
    id?: string;
    name: string;
    surname: string;
    age: number;
    email: string;
    password: string;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
    profilePicture: {
        profilePictureURL: string;
        profilePictureID: string;
    }
}