/**
 * @fileoverview Express routes configuration for User endpoints
 * @module UserRoutes
 * @requires express
 * @requires ../middlewares/authentication
 * @requires ../apps/user/controller
 * @author 2D3J Web Development
 */

import express from "express";
import { verifyToken } from "../middlewares/authentication";
import { UserController } from "../apps/user/controller";
import CloudinaryService from "../config/cloudinary";
import { handleMulterError } from "../middlewares/multer-error";

const userController = new UserController();
const router = express.Router();

/**
 * User routes for CRUD operations and authentication.
 *
 * @module routes/users
 * @requires express
 * @requires controllers/users
 */


// CREATE - Register a new user
/**
 * @route POST /users
 * @returns {Object} 201 - The newly created user.
 * @returns {Error} 500 - Server error.
 */
router.post('/', userController.create);

// LOGIN - Authenticate a user
/**
 * @route POST /users/login
 * @param {string} email - User email.
 * @param {string} password - User password.
 * @returns {Object} 200 - Authenticated user with JWT.
 * @returns {Error} 401 - Invalid credentials.
 */
router.post('/login', userController.login);

// PASSWORD RECOVERY - Send reset link
/**
 * @route POST /users/forgot-password
 * @param {string} email - User email.
 * @returns {Object} 200 - Message indicating if recovery link was sent.
 */
router.post('/forgot-password', userController.forgotPassword);

// PASSWORD RESET - Reset password with token
/**
 * @route POST /users/reset-password
 * @param {string} token - Reset token.
 * @param {string} newPassword - New password.
 * @param {string} confirmPassword - Confirmation of new password.
 * @returns {Object} 200 - Message confirming password reset.
 * @returns {Error} 400 - Invalid or expired token / password validation error.
 */
router.post('/reset-password', userController.resetPassword);

// CHANGE PASSWORD - Authenticated
/**
 * Change password for authenticated user
 * @route POST /users/change-password
 * @group Users
 * @param {string} currentPassword.form.required - Current password
 * @param {string} newPassword.form.required - New password (min 8)
 * @returns {object} 200 - { message: 'Contraseña actualizada' }
 * @returns {Error} 400 - Invalid payload or current password mismatch
 * @returns {Error} 401 - Unauthorized (missing/invalid token)
 * @returns {Error} 404 - User not found
 */
router.post('/change-password', verifyToken, userController.changePassword);

// READ - Get all users
/**
 * @route GET /users
 * @returns {Array<Object>} 200 - List of all users.
 * @returns {Error} 500 - Server error.
 */
router.get('/', userController.getAll);

// READ - Get a single user 
/**
 * @route GET /users/me
 * @middleware verifyToken - Ensures the user is authenticated.
 * @param {string} id - User ID.
 * @returns {Object} 200 - User object if found.
 * @returns {Error} 404 - User not found.
 * @returns {Error} 500 - Server error.
 */
router.get('/me', verifyToken, userController.getOne);

// VERIFY TOKEN - Validate JWT token
/**
 * @route GET /users/verify-token
 * @returns {Object} 200 - Token is valid.
 * @returns {Error} 401 - Invalid or expired token.
 */
router.get('/verify-token', verifyToken, (req, res) => {
    res.status(200).json({ valid: true, userId: req.user });
});

// UPDATE - Update a single user
/**
 * @route PUT /users/:id
 * @description Update user information (name, email, etc.)
 * @access Protected - Requires valid JWT token
 * @middleware verifyToken - Validates the JWT token and ensures user authentication
 * @param {string} id - User ID in URL parameters
 * @requestBody {Object} User data fields to update (name, email, etc.)
 * @responseBody {Object} Updated user object with success message
 * @returns {200} User updated successfully
 * @returns {400} Missing ID, duplicate email, or invalid data
 * @returns {401} Invalid or missing JWT token
 * @returns {404} User not found
 * @returns {500} Server error
 * @note Password cannot be updated through this endpoint, use /change-password instead
 */
router.put('/:id', verifyToken, userController.update);

/**
 * @route PUT /users/update-pfp/:id
 * @description Upload/Update user profile picture (avatar)
 * @access Protected - Requires valid JWT token
 * @middleware verifyToken - Validates the JWT token
 * @middleware CloudinaryService.getAvatarUploader() - Handles file upload to Cloudinary
 * @middleware handleMulterError - Catches and formats Multer upload errors
 * @param {string} id - User ID in URL parameters
 * @requestBody {File} pfp - Image file (JPG, PNG, WEBP) max 5MB
 * @responseBody {Object} Updated user with new profile picture URL and ID
 * @returns {200} Avatar uploaded successfully
 * @returns {400} Missing ID or no file uploaded
 * @returns {401} Invalid or missing JWT token
 * @returns {404} User not found
 * @returns {500} Server error
 * @note Automatically deletes old avatar from Cloudinary (unless it's default: Global_Profile_Picture_CS_uhfhdy)
 * @note Transformations applied: 600x600px, face gravity crop, quality auto:good, webp format
 * @note Storage folder: CINEMA_SPACE/PFP
 */
router.put('/update-pfp/:id', verifyToken, CloudinaryService.getAvatarUploader().single('pfp'), handleMulterError, userController.uploadAvatar);

// DELETE - Delete a single user
/**
 * @route DELETE /api/users/:id
 * @description Delete user by ID
 * @access Public
 * @param {string} id - User ID
 * @returns {Object} 200 - The deleted user object.
 * @returns {Object} 500 - Internal server error.
 */
router.delete('/:id', userController.delete);

module.exports = router;