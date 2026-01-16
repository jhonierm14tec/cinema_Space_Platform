/**
 * @fileoverview Email recovery service using Nodemailer
 * @module EmailRecoveryMiddleware
 * @requires dotenv
 * @requires nodemailer
 * @author 2D3J Web Development
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

dotenv.config();

// Environment variables for email configuration
const HOST = process.env.EMAIL_HOST;
const PORT = process.env.EMAIL_PORT;
const USER = process.env.EMAIL_USER;
const PASSWORD = process.env.EMAIL_PASSWORD;

// Validate required email configuration
if (!HOST || !PORT || !USER || !PASSWORD) {
    console.error('Faltan variables en el .env para nodemailer');
    console.error('Variables requeridas: EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASSWORD');
    throw new Error('Missing required environment variables for Nodemailer configuration.');
}

/**
 * Nodemailer transporter configuration
 * @description Creates a transport instance for sending emails via SMTP
 * @type {nodemailer.Transporter}
 */
const transporter = nodemailer.createTransport({
    host: HOST,
    port: Number(PORT), // Convert string to number
    auth: {
        user: USER,
        pass: PASSWORD
    }
});

/**
 * Sends a password recovery email with a reset link
 * @async
 * @function sendRecoveryEmail
 * @param {string} email - Recipient's email address
 * @param {string} resetLink - URL for password reset (valid for 1 hour)
 * @returns {Promise<void>} Resolves when email is sent successfully
 * @throws {Error} If email sending fails
 * 
 * @description
 * Sends a professional HTML-formatted email containing:
 * - Password reset link with 1-hour expiration
 * - Branded CinemaSpace template
 * - Security warning about link expiration
 * - Fallback plain link for email clients that don't support buttons
 * 
 * @example
 * await sendRecoveryEmail(
 *   'user@example.com',
 *   'https://cinemaspace.com/reset-password?token=abc123'
 * );
 * 
 * @note The email is sent from the EMAIL_USER configured in .env
 * @note Link expires in 1 hour for security purposes
 */
export async function sendRecoveryEmail(email: string, resetLink: string): Promise<void> {
    const mailOptions = {
        from: `"Cinema Space" <${USER}>`, // Use template literal correctly
        to: email,
        subject: 'Recuperación de contraseña - CinemaSpace',
        html: `
            <div style="max-width: 600px; margin: 0 auto; font-family: Arial, sans-serif;">
                <h1 style="color: #333; text-align: center;">🎬 CinemaSpace</h1>
                <h2 style="color: #666;">Recuperación de contraseña</h2>
                <p>Hola,</p>
                <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en CinemaSpace.</p>
                <p>Para restablecer tu contraseña, haz click en el siguiente botón:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetLink}" 
                       style="background-color: #007bff; color: white; padding: 12px 24px; 
                              text-decoration: none; border-radius: 5px; display: inline-block;">
                        Restablecer Contraseña
                    </a>
                </div>
                <p><strong>⚠️ Importante:</strong> Este enlace expirará en 1 hora por seguridad.</p>
                <p>Si no solicitaste este cambio, puedes ignorar este correo de forma segura.</p>
                <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
                <p style="color: #888; font-size: 12px;">
                    Este correo fue enviado desde CinemaSpace. Si tienes problemas con el botón, 
                    puedes copiar y pegar este enlace en tu navegador: ${resetLink}
                </p>
            </div>
        `,
    };

    try {
        const info = await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error('Error al enviar email:', error);
        throw error;
    }
}