/**
 * @fileoverview Data Access Object for User entity database operations
 * @module UserDAO
 * @requires ../models/user-model
 * @requires ../types/user
 * @requires bcrypt
 * @author 2D3J Web Development
 */

import { UserDocument, UserModel } from "../models/user-model";
import { User } from "../types/user";

/**
 * Data Access Object for User entity database operations
 * @class UserDAO
 */
export class UserDAO {
    /**
     * Create a new user in the database
     * @async
     * @method createUser
     * @param {User} data - The user data to create
     * @returns {Promise<User>} The created user
     * @throws {Error} If validation fails or database error occurs
     */
    async createUser(data: User): Promise<User> {
        const user = new UserModel(data);
        return await user.save();
    }

    /**
     * Retrieve all users from the database
     * @async
     * @method getAllUsers
     * @returns {Promise<User[]>} Array of all users
     */
    async getAllUsers(): Promise<User[]> {
        return await UserModel.find()
    }

    /**
     * Retrieve a single user by ID
     * @async
     * @method getOneUser
     * @param {string} id - User's MongoDB ID
     * @returns {Promise<User | null>} User if found, null otherwise
     */
    async getOneUser(id: string): Promise<User | null> {
        return await UserModel.findById(id);
    }

    /**
     * Update a user's information
     * @async
     * @method updateUser
     * @param {string} id - User's MongoDB ID
     * @param {Partial<User>} newData - Fields to update
     * @returns {Promise<User | null>} Updated user or null if not found
     * @throws {Error} If validation fails
     */
    async updateUser(id: string, newData: Partial<User>): Promise<User | null> {
        return await UserModel.findByIdAndUpdate(id, newData, { new: true, runValidators: true });
    }

    /**
     * Delete a user from the database
     * @async
     * @method deleteUser
     * @param {string} id - User's MongoDB ID
     * @returns {Promise<void>}
     */
    async deleteUser(id: string): Promise<void> {
        await UserModel.findByIdAndDelete(id);
    }

    /**
     * Find a user for login authentication
     * @async
     * @method findForLogin
     * @param {string} email - User's email
     * @param {string} password - Plain text password to validate
     * @returns {Promise<UserDocument | null>} User document if found and password valid, null otherwise
     */
    async findForLogin(email: string, password: string): Promise<UserDocument | null> {
        const user = await UserModel.findOne({ email });
        if (!user) return null;

        const isPasswordValid = await user.comparePassword(password);
        return isPasswordValid ? user : null;
    }

    /**
     * Find a user by their password reset token
     * @async
     * @method findByResetToken
     * @param {string} token - Password reset token
     * @returns {Promise<User | null>} User if found, null otherwise
     */
    async findByResetToken(token: string): Promise<User | null> {
        return await UserModel.findOne({ resetPasswordToken: token });
    }

    /**
     * Find a user by their email address
     * @async
     * @method findByEmail
     * @param {string} email - User's email address
     * @returns {Promise<User | null>} User if found, null otherwise
     */
    async findByEmail(email: string): Promise<User | null> {
        return await UserModel.findOne({ email });
    }

    /**
     * Reset a user's password using a reset token
     * @async
     * @method resetUserPassword
     * @param {string} token - Valid password reset token
     * @param {string} hashedPassword - Pre-hashed password to set
     * @returns {Promise<User | null>} Updated user or null if token invalid
     * @remarks This method expects a pre-hashed password since findOneAndUpdate doesn't trigger pre-save hooks
     */
    async resetUserPassword(token: string, hashedPassword: string): Promise<User | null> {
        // Use findOneAndUpdate with pre-hashed password since findOneAndUpdate doesn't trigger pre-save hooks
        return await UserModel.findOneAndUpdate(
            { resetPasswordToken: token },
            { 
                password: hashedPassword, // Already hashed password
                $unset: { 
                    resetPasswordToken: "",
                    resetPasswordExpires: ""
                }
            },
            { new: true, runValidators: false } // Skip validation since we're passing pre-hashed password
        );
    }

    /**
     * Update a user's password directly by user ID
     * @async
     * @method updateUserPassword
     * @param {string} userId - User's MongoDB ID
     * @param {string} hashedPassword - Pre-hashed password to set
     * @returns {Promise<User | null>} Updated user or null if not found
     * @remarks This method expects a pre-hashed password since findByIdAndUpdate doesn't trigger pre-save hooks
     */
    async updateUserPassword(userId: string, hashedPassword: string): Promise<User | null> {
        return await UserModel.findByIdAndUpdate(
            userId,
            { password: hashedPassword },
            { new: true, runValidators: false } // Skip validation since we're passing pre-hashed password
        );
    }
}