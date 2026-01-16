/**
 * @fileoverview Mongoose model definition for User entity
 * @module UserModel
 * @requires mongoose
 * @requires ../types/user
 * @requires bcrypt
 * @author 2D3J Web Development
 */

import { Schema, model, Document } from 'mongoose';
import { User } from '../types/user';
import bcrypt from 'bcrypt'

export interface UserDocument extends Omit<User, 'id'>, Document {
    comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema(
    {
        name: { type: String, required: true },
        surname: { type: String, required: true },
        age: { type: Number, required: true, min: [13, "La edad mínima permitida es 13 años"] },
        email: { type: String, required: true, unique: true },
        password: { type: String, required: true, minlength: [8, "La contraseña debe tener al menos 8 caracteres"] },
        resetPasswordToken: String,
        resetPasswordExpires: Date,
        profilePicture: {
            profilePictureURL: { type: String, default: 'https://res.cloudinary.com/dsyxsanls/image/upload/v1760023153/Global_Profile_Picture_CS_uhfhdy.png' },
            profilePictureID: { type: String, default: 'Global_Profile_Picture_CS_uhfhdy' }
        },
    },
    {
        timestamps: true, // create createdAt and updatedAt fields automatically
    }
);

/**
 * Pre-save middleware for the User schema.
 * 
 * This middleware automatically hashes the password before saving the user
 * document in the database. The hashing is performed only if the password 
 * has been modified. It uses bcrypt with a salt round of 10.
 *
 * @function
 * @param {Function} next - Callback to pass control to the next middleware.
 * @throws {Error} Will pass an error to `next()` if hashing fails.
 */
UserSchema.pre('save', async function (next) {
    // Only hash if the password has been modified
    if (!this.isModified('password')) return next();

    try {
        // Hash the password with 10 salt rounds
        const hashedPassword = await bcrypt.hash(this.password, 10);
        this.password = hashedPassword;
        next();
    } catch (error: unknown) {
        // Type guard to ensure error is an Error instance
        if (error instanceof Error) {
            next(error);
        } else {
            next(new Error('An unknown error occurred during password hashing'));
        }
    }
});

/**
 * Compare a plain text password with the hashed password stored in the database.
 *
 * @async
 * @function comparePassword
 * @memberof User
 * @instance
 * @param {string} candidatePassword - The plain text password provided by the user.
 * @returns {Promise<boolean>} - Returns true if the passwords match, false otherwise.
 */
UserSchema.methods.comparePassword = async function (candidatePassword: string) {
    return await bcrypt.compare(candidatePassword, this.password);
};

export const UserModel = model<UserDocument>('User', UserSchema);