/**
 * @fileoverview User controller handling HTTP requests and business logic
 * @module UserController
 * @requires express
 * @requires ../../dao/user-dao
 * @requires ../../models/user-model
 * @requires crypto
 * @requires bcrypt
 * @requires ../../middlewares/email-recovery
 * @requires ../../middlewares/authentication
 * @author 2D3J Web Development
 */

import { Request, Response } from "express";
import { UserDAO } from "../../dao/user-dao";
import { UserModel } from "../../models/user-model";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { sendRecoveryEmail } from '../../middlewares/email-recovery';
import { generateToken } from "../../middlewares/authentication";
import CloudinaryService from "../../config/cloudinary";

const userDAO = new UserDAO();

export class UserController {

    /**
     * Creates a new user account
     * @async
     * @method create
     * @param {Request} req - Express request object with user data in body
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * @throws {Error} If validation fails or database error occurs
     * 
     * @example
     * Request body:
     * {
     *   "name": "John Doe",
     *   "email": "john@example.com",
     *   "password": "securepassword"
     * }
     * 
     * Success Response (201):
     * {
     *   "id": "123",
     *   "name": "John Doe",
     *   "email": "john@example.com"
     * }
     */
    async create(req: Request, res: Response): Promise<void> {
        try {
            const userData = req.body;
            const newUser = await userDAO.createUser(userData);
            res.status(201).json(newUser);
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves all users from the database
     * @async
     * @method getAll
     * @param {Request} req - Express request object
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Success Response (200):
     * [
     *   {
     *     "id": "123",
     *     "name": "John Doe",
     *     "email": "john@example.com"
     *   },
     *   ...
     * ]
     */
    async getAll(req: Request, res: Response): Promise<void> {
        try {
            const users = await userDAO.getAllUsers();
            res.status(200).json(users);
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Retrieves the authenticated user's profile
     * @async
     * @method getOne
     * @param {Request} req - Express request object with user JWT payload
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Success Response (200):
     * {
     *   "success": true,
     *   "message": "Usuario encontrado",
     *   "data": {
     *     "id": "123",
     *     "name": "John Doe",
     *     "email": "john@example.com"
     *   }
     * }
     * 
     * Error Responses:
     * 401: { "error": "Usuario no autenticado" }
     * 404: { "error": "Usuario no encontrado" }
     */
    async getOne(req: Request, res: Response): Promise<void> {
        try {
            // Get the user ID from the JWT payload
            const userId = (req.user as any)?.id;

            if (!userId) {
                res.status(401).json({ error: 'Usuario no autenticado' });
                return;
            }

            // Fetch the actual user data from database
            const user = await userDAO.getOneUser(userId);

            if (!user) {
                res.status(404).json({ error: 'Usuario no encontrado' });
                return;
            }

            // Return the user data, not the JWT payload
            res.status(200).json({
                success: true,
                message: 'Usuario encontrado',
                data: user
            });
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Authenticates a user and returns a JWT token
     * @async
     * @method login
     * @param {Request} req - Express request object with login credentials
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request body:
     * {
     *   "email": "john@example.com",
     *   "password": "userpassword"
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "Usuario autenticado",
     *   "token": "jwt-token-string",
     *   "user": {
     *     "id": "123",
     *     "name": "John Doe",
     *     "email": "john@example.com"
     *   }
     * }
     * 
     * Error Response (401):
     * {
     *   "message": "Credenciales inválidas"
     * }
     */
    async login(req: Request, res: Response): Promise<void> {
        try {
            const { email, password } = req.body;
            const userExists = await userDAO.findForLogin(email, password);

            if (!userExists) {
                res.status(401).json({ message: "Credenciales inválidas" });
                return;
            }

            const token = generateToken(userExists);

            res.status(200).json({
                message: "Usuario autenticado",
                token,
                user: {
                    id: userExists._id,
                    name: userExists.name,
                    email: userExists.email
                }
            });
        } catch (error) {
            res.status(500).send(error);
        }
    }

    /**
     * Initiates the password recovery process
     * @async
     * @method forgotPassword
     * @param {Request} req - Express request object with user's email
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request body:
     * {
     *   "email": "john@example.com"
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "Si el correo existe, se enviará un enlace de recuperación"
     * }
     * 
     * Error Responses:
     * 400: { 
     *   "error": "Email requerido",
     *   "message": "Por favor proporciona tu correo electrónico"
     * }
     * 400: {
     *   "error": "Email inválido",
     *   "message": "Por favor proporciona un correo electrónico válido"
     * }
     */
    async forgotPassword(req: Request, res: Response): Promise<void> {
        try {
            const { email } = req.body;

            // Validate input
            if (!email) {
                res.status(400).json({
                    error: 'Email requerido',
                    message: 'Por favor proporciona tu correo electrónico'
                });
                return;
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                res.status(400).json({
                    error: 'Email inválido',
                    message: 'Por favor proporciona un correo electrónico válido'
                });
                return;
            }

            const user = await userDAO.findByEmail(email);

            // Always return the same response for security (don't reveal if email exists)
            if (!user) {
                res.status(200).json({
                    message: "Si el correo existe, se enviará un enlace de recuperación"
                });
                return;
            }

            // Generate reset token
            const resetToken = crypto.randomBytes(32).toString("hex");

            // Update user with reset token and expiration (1 hour)
            const userId = user.id?.toString();
            if (!userId) {
                res.status(500).json({
                    error: 'Error del servidor',
                    message: 'No se pudo procesar la solicitud'
                });
                return;
            }

            const updatedUser = await userDAO.updateUser(userId, {
                resetPasswordToken: resetToken,
                resetPasswordExpires: new Date(Date.now() + 60 * 60 * 1000) // 1 hour
            });

            if (!updatedUser) {
                res.status(500).json({
                    error: 'Error del servidor',
                    message: 'No se pudo procesar la solicitud'
                });
                return;
            }

            // Build reset link
            const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
            const resetPath = process.env.RESET_PATH || '/reset-password';
            const resetLink = `${baseUrl}${resetPath}?token=${resetToken}`;

            // Send recovery email
            await sendRecoveryEmail(email, resetLink);

            res.status(200).json({
                message: "Si el correo existe, se enviará un enlace de recuperación"
            });

        } catch (error: unknown) {
            console.error('Error in forgot password:', error);
            res.status(500).json({
                error: 'Error del servidor',
                message: 'Ocurrió un error interno del servidor'
            });
        }
    }

    /**
     * Resets a user's password using a valid reset token
     * @async
     * @method resetPassword
     * @param {Request} req - Express request object with token and new password
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request query parameters:
     * ?token=reset-token-string
     * 
     * Request body:
     * {
     *   "password": "newSecurePassword"
     * }
     * 
     * Success Response (200):
     * {
     *   "message": "Contraseña actualizada exitosamente"
     * }
     * 
     * Error Responses:
     * 400: {
     *   "error": "Token inválido",
     *   "message": "Token de recuperación requerido"
     * }
     * 400: {
     *   "error": "Token inválido",
     *   "message": "El enlace de recuperación no es válido"
     * }
     */
    async resetPassword(req: Request, res: Response): Promise<void> {
        try {
            const { token } = req.query;
            const { password: newPassword } = req.body;

            // Validate token parameter
            if (!token || typeof token !== 'string') {
                res.status(400).json({
                    error: 'Token inválido',
                    message: 'Token de recuperación requerido'
                });
                return;
            }

            // Find user by reset token
            const user = await userDAO.findByResetToken(token);
            console.log(token);
            if (!user) {
                res.status(400).json({
                    error: 'Token inválido',
                    message: 'El enlace de recuperación no es válido'
                });
                return;
            }

            // Check if token has expired
            if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires).getTime() < Date.now()) {
                res.status(400).json({
                    error: 'Token expirado',
                    message: 'El enlace de recuperación ha caducado'
                });
                return;
            }

            // Validate new password
            if (!newPassword) {
                res.status(400).json({
                    error: 'Contraseña requerida',
                    message: 'Por favor proporciona una nueva contraseña'
                });
                return;
            }

            // Validate password strength
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
            if (!passwordRegex.test(newPassword)) {
                res.status(400).json({
                    error: 'Contraseña inválida',
                    message: "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número"
                });
                return;
            }

            // Update user password and clear reset token using pre-save hook
            const hashedPassword = await bcrypt.hash(newPassword, 10);
            const updatedUser = await userDAO.resetUserPassword(token, hashedPassword);

            if (!updatedUser) {
                res.status(500).json({
                    error: 'Error de actualización',
                    message: 'No se pudo actualizar la contraseña'
                });
                return;
            }

            res.status(200).json({
                success: true,
                message: "Contraseña actualizada exitosamente"
            });

        } catch (error: unknown) {
            console.error('Error in reset password:', error);
            res.status(500).json({
                error: 'Error del servidor',
                message: 'Ocurrió un error interno del servidor'
            });
        }
    }

    /**
     * Changes the password for an authenticated user
     * @async
     * @method changePassword
     * @param {Request} req - Express request object with current and new password
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request body:
     * {
     *   "currentPassword": "oldPassword",
     *   "newPassword": "newSecurePassword"
     * }
     * 
     * Success Response (200):
     * {
     *   "success": true,
     *   "message": "Contraseña actualizada exitosamente"
     * }
     * 
     * Error Responses:
     * 400: {
     *   "error": "Datos incompletos",
     *   "message": "Contraseña actual y nueva contraseña son requeridas"
     * }
     * 401: {
     *   "error": "No autorizado",
     *   "message": "Usuario no autenticado"
     * }
     * 400: {
     *   "error": "Contraseña incorrecta",
     *   "message": "La contraseña actual es incorrecta"
     * }
     * 400: {
     *   "error": "Contraseña inválida",
     *   "message": "La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número"
     * }
     */
    async changePassword(req: Request, res: Response): Promise<void> {
        try {
            const { currentPassword, newPassword } = req.body;

            // Input validation
            if (!currentPassword || !newPassword) {
                res.status(400).json({
                    error: 'Datos incompletos',
                    message: 'Contraseña actual y nueva contraseña son requeridas'
                });
                return;
            }

            // Get user ID from JWT token (assuming it's set by auth middleware)
            const userId = (req.user as any)?.id;
            if (!userId) {
                res.status(401).json({
                    error: 'No autorizado',
                    message: 'Usuario no autenticado'
                });
                return;
            }

            // Get user from database
            const user = await userDAO.getOneUser(userId);
            if (!user) {
                res.status(404).json({
                    error: 'Usuario no encontrado',
                    message: 'El usuario no existe'
                });
                return;
            }

            // Cast to UserDocument to access comparePassword method
            const userDocument = await UserModel.findById(userId);
            if (!userDocument) {
                res.status(404).json({
                    error: 'Usuario no encontrado',
                    message: 'El usuario no existe'
                });
                return;
            }

            // Verify current password
            const isCurrentPasswordValid = await userDocument.comparePassword(currentPassword);
            if (!isCurrentPasswordValid) {
                res.status(400).json({
                    error: 'Contraseña incorrecta',
                    message: 'La contraseña actual es incorrecta'
                });
                return;
            }

            // Validate new password strength
            const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
            if (!passwordRegex.test(newPassword)) {
                res.status(400).json({
                    error: 'Contraseña inválida',
                    message: 'La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número'
                });
                return;
            }

            // Hash the new password
            const hashedPassword = await bcrypt.hash(newPassword, 10);

            // Update password with pre-hashed password
            const updatedUser = await userDAO.updateUserPassword(userId, hashedPassword);
            if (!updatedUser) {
                res.status(500).json({
                    error: 'Error de actualización',
                    message: 'No se pudo actualizar la contraseña'
                });
                return;
            }

            res.status(200).json({
                success: true,
                message: 'Contraseña actualizada exitosamente'
            });

        } catch (error: unknown) {
            console.error('Error changing password:', error);
            res.status(500).json({
                error: 'Error del servidor',
                message: 'Ocurrió un error interno del servidor'
            });
        }
    }

    /**
     * Updates a user's information
     * @async
     * @method update
     * @param {Request} req - Express request object with user data and ID parameter
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request parameters:
     * /api/users/:id
     * 
     * Request body:
     * {
     *   "name": "Updated Name",
     *   "email": "newemail@example.com"
     * }
     * 
     * Success Response (200):
     * {
     *   "success": true,
     *   "message": "Usuario actualizado exitosamente",
     *   "data": {
     *     "id": "123",
     *     "name": "Updated Name",
     *     "email": "newemail@example.com"
     *   }
     * }
     * 
     * Error Responses:
     * 400: { "error": "ID requerido" }
     * 404: { "error": "Usuario no encontrado" }
     * 400: {
     *   "error": "Email duplicado",
     *   "message": "Este correo ya está en uso"
     * }
     * 400: {
     *   "error": "Datos inválidos",
     *   "message": "Por favor verifica que todos los campos estén correctos"
     * }
     */
    async update(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;

            if (!id) {
                res.status(400).json({ error: 'ID requerido.' });
                return;
            }

            const user = await userDAO.getOneUser(id);
            if (!user) {
                res.status(404).json({ error: 'Usuario no encontrado' });
                return;
            }

            const updatedUser = await userDAO.updateUser(id, req.body);
            res.status(200).json({
                success: true,
                message: 'Usuario actualizado exitosamente',
                data: updatedUser
            });

        } catch (error: unknown) {
            console.error('Error updating user:', error);

            // Type guard for MongoDB errors
            const mongoError = error as any;

            // Handle MongoDB duplicate key error (email already exists)
            if (mongoError.code === 11000) {
                res.status(400).json({
                    error: 'Email duplicado',
                    message: 'Este correo ya está en uso'
                });
                return;
            }

            // Handle validation errors
            if (mongoError.name === 'ValidationError') {
                res.status(400).json({
                    error: 'Datos inválidos',
                    message: 'Por favor verifica que todos los campos estén correctos',
                    details: mongoError.message
                });
                return;
            }

            // Handle cast errors (invalid ObjectId)
            if (mongoError.name === 'CastError') {
                res.status(400).json({
                    error: 'ID inválido',
                    message: 'El ID proporcionado no es válido'
                });
                return;
            }

            // Generic server error
            res.status(500).send(error);
        }
    }

    /**
     * Uploads or updates a user's profile picture (avatar)
     * @async
     * @method uploadAvatar
     * @param {Request} req - Express request object with user ID in params and file in multipart/form-data
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @description
     * Handles avatar image upload to Cloudinary with automatic:
     * - Validation of user ID and file presence
     * - Deletion of old avatar (unless it's the default: Global_Profile_Picture_CS_uhfhdy)
     * - Update of database with new avatar URL and public ID
     * - Image transformations: 600x600px, face gravity crop, quality auto:good, webp format
     * 
     * @example
     * Request params: { id: "64f5a8b4c2d1e9f3a1b2c3d4" }
     * Request file: pfp (multipart/form-data)
     * 
     * Success Response (200):
     * {
     *   "message": "Avatar uploaded successfully",
     *   "user": {
     *     "id": "64f5a8b4c2d1e9f3a1b2c3d4",
     *     "name": "John Doe",
     *     "email": "john@example.com",
     *     "profilePicture": {
     *       "profilePictureURL": "https://res.cloudinary.com/.../pfp_xyz.webp",
     *       "profilePictureID": "CINEMA_SPACE/PFP/pfp_xyz"
     *     },
     *     ...
     *   }
     * }
     * 
     * Error Response (400):
     * {
     *   "message": "No file uploaded"
     * }
     * 
     * Error Response (404):
     * {
     *   "message": "User not found"
     * }
     * 
     * Error Response (500):
     * {
     *   "success": false,
     *   "message": "Internal server error",
     *   "error": "Error message"
     * }
     * 
     * @note Requires Cloudinary middleware: CloudinaryService.getAvatarUploader()
     * @note Max file size: 5MB
     * @note Allowed formats: JPG, JPEG, PNG, WEBP
     * @note Storage folder: CINEMA_SPACE/PFP
     * @note Smart cropping with face detection gravity
     */
    async uploadAvatar(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;

            if (!id) {
                res.status(400).json({ message: 'Id in the route is missing' });
                return;
            }

            if (!req.file) {
                res.status(400).json({ message: 'No file uploaded' });
                return;
            }

            const user = await userDAO.getOneUser(id);
            if (!user) {
                res.status(404).json({ message: 'User not found' });
                return;
            }

            const file = req.file as any;
            const newAvatarURL = file.path;
            const newAvatarID = file.filename;

            // Delete old avatar from Cloudinary if it's not the default
            const defaultFilmID = 'Global_Profile_Picture_CS_uhfhdy';
            if (user.profilePicture.profilePictureID && user.profilePicture.profilePictureID !== defaultFilmID) {
                try {
                    await CloudinaryService.deleteFile(user.profilePicture.profilePictureID, 'image');
                } catch (deleteError) {
                    console.error('Error deleting old avatar:', deleteError);
                    // Continue even if deletion fails
                }
            }

            // Update user with new avatar
            const updatedUser = await userDAO.updateUser(id, {
                profilePicture: {
                    profilePictureURL: newAvatarURL,
                    profilePictureID: newAvatarID
                }
            });

            res.status(200).json({ message: 'Avatar uploaded successfully', user: updatedUser });

        } catch (error) {
            console.error('Error uploading avatar:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    /**
     * Deletes a user account
     * @async
     * @method delete
     * @param {Request} req - Express request object with user ID parameter
     * @param {Response} res - Express response object
     * @returns {Promise<void>}
     * 
     * @example
     * Request parameters:
     * /api/users/:id
     * 
     * Success Response (200):
     * {
     *   "message": "Usuario eliminado"
     * }
     * 
     * Error Responses:
     * 400: { "message": "ID requerido" }
     * 404: { "message": "Cuenta no existe" }
     */
    async delete(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;

            if (!id) {
                res.status(400).json({ message: "ID requerido" });
                return;
            }

            const userExists = await userDAO.getOneUser(id);
            if (!userExists) {
                res.status(404).json({ message: "Cuenta no existe" });
                return;
            }

            await userDAO.deleteUser(id);
            res.status(200).json({ message: "Usuario eliminado" });
        } catch (error) {
            res.status(500).send(error);
        }
    }
}