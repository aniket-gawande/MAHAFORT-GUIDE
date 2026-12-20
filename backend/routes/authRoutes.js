const express = require('express');
const crypto = require('crypto');
const sharp = require('sharp');
const router = express.Router();
const { generateToken, protect } = require('../middleware/auth');
const cloudinaryService = require('../services/cloudinaryService');
const emailService = require('../services/emailService');

// Use MongoDB User model if connected, otherwise use JSON file storage
const getUserModel = () => {
    if (global.mongoConnected) {
        return require('../models/User');
    }
    return require('../models/FileUser');
};

// Google OAuth - only initialize if client ID is set
let googleClient = null;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID?.trim();
if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_ID !== 'your_google_client_id_here') {
    const { OAuth2Client } = require('google-auth-library');
    googleClient = new OAuth2Client(GOOGLE_CLIENT_ID);
}

// Verify the Google signature and audience on the server.
const verifyGoogleCredential = async (credential) => {
    if (!googleClient) throw new Error('Google OAuth is not configured');
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
    return ticket.getPayload();
};

router.get('/config', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({
        googleClientId: googleClient ? GOOGLE_CLIENT_ID : null,
        profileMediaConfigured: cloudinaryService.isConfigured(),
    });
});

// ==========================================
// POST /api/auth/register - Register new user
// ==========================================
router.post('/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validation
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        // Check if user already exists
        const User = getUserModel();
        const existingUser = await User.findOne({
            $or: [{ email }, { username }]
        });

        if (existingUser) {
            if (existingUser.email === email) {
                return res.status(400).json({ message: 'Email already registered' });
            }
            return res.status(400).json({ message: 'Username already taken' });
        }

        // Create user
        const user = await User.create({
            username,
            email,
            password,
            authProvider: 'local'
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                banner: user.banner || '',
                role: user.role,
                authProvider: user.authProvider
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// ==========================================
// POST /api/auth/login - Login user
// ==========================================
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Find user by email
        const User = getUserModel();
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if user registered with Google
        if (user.authProvider === 'google' && !user.password) {
            return res.status(401).json({ 
                message: 'This account uses Google Sign-In. Please login with Google.' 
            });
        }

        // Compare password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = generateToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                banner: user.banner || '',
                role: user.role,
                authProvider: user.authProvider
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// ==========================================
// POST /api/auth/google - Google OAuth login
// ==========================================
router.post('/google', async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({ message: 'Google credential is required' });
        }

        if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID === 'your_google_client_id_here') {
            return res.status(500).json({ message: 'Google OAuth is not configured on the server. Please set GOOGLE_CLIENT_ID in .env' });
        }

        // Verify Google token (with fallback)
        const payload = await verifyGoogleCredential(credential);
        const { sub: googleId, email, name, picture } = payload;

        // Check if user already exists with this Google ID
        const User = getUserModel();
        let user = await User.findOne({ googleId });

        if (!user) {
            // Check if email already exists (user might have registered with email/password)
            user = await User.findOne({ email });

            if (user) {
                // Link Google account to existing user
                user.googleId = googleId;
                user.authProvider = 'google';
                if (picture && !user.avatar) user.avatar = picture;
                await user.save();
            } else {
                // Create new user with Google info
                const username = name.replace(/\s+/g, '_').toLowerCase() + '_' + Math.random().toString(36).substring(2, 6);
                
                user = await User.create({
                    username,
                    email,
                    googleId,
                    avatar: picture || '',
                    authProvider: 'google'
                });
            }
        }

        const token = generateToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                banner: user.banner || '',
                role: user.role,
                authProvider: user.authProvider
            }
        });
    } catch (error) {
        console.error('Google auth error:', error.message || error);
        
        // Provide specific error messages for common issues
        let message = 'Google authentication failed';
        if (error.message?.includes('Token used too late') || error.message?.includes('expired')) {
            message = 'Google token expired. Please try signing in again.';
        } else if (error.message?.includes('audience') || error.message?.includes('client_id') || error.message?.includes('Wrong recipient')) {
            message = 'Google Client ID mismatch. Please check server configuration.';
        } else if (error.message?.includes('Invalid token') || error.message?.includes('Malformed')) {
            message = 'Invalid Google token. Please try signing in again.';
        } else if (error.message?.includes('network') || error.message?.includes('ENOTFOUND') || error.message?.includes('fetch')) {
            message = 'Could not verify Google token - network error. Check your internet connection.';
        }
        
        res.status(500).json({ message });
    }
});

// ==========================================
// PASSWORD RESET (Forgot / Reset)
// ==========================================
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const RESET_WINDOW_MS = 15 * 60 * 1000;
const resetRateBuckets = new Map();

const checkRateLimit = (key, maxAttempts) => {
    const now = Date.now();
    const history = (resetRateBuckets.get(key) || []).filter(ts => now - ts < RESET_WINDOW_MS);
    if (history.length >= maxAttempts) {
        resetRateBuckets.set(key, history);
        return false;
    }
    history.push(now);
    resetRateBuckets.set(key, history);
    // Keep map bounded in long-running processes
    if (resetRateBuckets.size > 5000) {
        for (const [k, list] of resetRateBuckets.entries()) {
            const active = list.filter(ts => now - ts < RESET_WINDOW_MS);
            if (active.length === 0) resetRateBuckets.delete(k);
            else resetRateBuckets.set(k, active);
        }
    }
    return true;
};

const hashResetToken = (rawToken) =>
    crypto.createHash('sha256').update(String(rawToken)).digest('hex');

const findUserByValidResetToken = async (User, tokenHash) => {
    if (global.mongoConnected) {
        return User.findOne({
            resetPasswordTokenHash: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
        });
    }
    return User.findByResetTokenHash(tokenHash);
};

// POST /api/auth/forgot-password - Send reset link email
router.post('/forgot-password', async (req, res) => {
    try {
        const email = String(req.body?.email || '').trim().toLowerCase();
        if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }

        if (!emailService.isConfigured()) {
            return res.status(503).json({
                message: 'Password reset email service is not configured on the server.',
            });
        }

        const ipKey = `ip:${req.ip || req.socket?.remoteAddress || 'unknown'}`;
        const emailKey = `email:${email}`;
        if (!checkRateLimit(ipKey, 8) || !checkRateLimit(emailKey, 3)) {
            return res.status(429).json({
                message: 'Too many reset requests. Please wait 15 minutes and try again.',
            });
        }

        const genericResponse = {
            success: true,
            message: 'If an account with that email exists, a password reset link has been sent.',
        };

        const User = getUserModel();
        const user = await User.findOne({ email });
        if (!user) {
            return res.json(genericResponse);
        }

        // Google-only accounts have no local password to reset
        if (user.authProvider === 'google' && !user.password) {
            try {
                await emailService.sendGoogleAccountNoticeEmail({
                    to: user.email,
                    username: user.username,
                });
            } catch (err) {
                console.error('Google account notice email error:', err.message || err);
            }
            return res.json(genericResponse);
        }

        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashResetToken(rawToken);
        const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

        const prevHash = user.resetPasswordTokenHash || '';
        const prevExpires = user.resetPasswordExpires || null;

        user.resetPasswordTokenHash = tokenHash;
        user.resetPasswordExpires = expiresAt;
        await user.save();

        const baseUrl = (process.env.FRONTEND_URL || process.env.CORS_ORIGIN?.split(',')[0] || 'http://localhost:3000')
            .trim()
            .replace(/\/+$/, '');
        const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

        try {
            await emailService.sendPasswordResetEmail({
                to: user.email,
                username: user.username,
                resetUrl,
            });
        } catch (err) {
            console.error('Password reset email send error:', err.message || err);
            // Roll back token if email failed to send
            user.resetPasswordTokenHash = prevHash;
            user.resetPasswordExpires = prevExpires;
            await user.save().catch(() => {});
            return res.status(502).json({
                message: 'Could not send reset email right now. Please try again shortly.',
            });
        }

        return res.json(genericResponse);
    } catch (error) {
        console.error('Forgot password error:', error.message || error);
        return res.status(500).json({ message: 'Server error while requesting password reset.' });
    }
});

// POST /api/auth/reset-password - Verify token and set new password
router.post('/reset-password', async (req, res) => {
    try {
        const token = String(req.body?.token || '').trim();
        const password = String(req.body?.password || '');

        if (!/^[a-f0-9]{64}$/i.test(token)) {
            return res.status(400).json({
                message: 'Invalid or expired reset link. Please request a new one.',
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                message: 'Password must be at least 6 characters.',
            });
        }

        const User = getUserModel();
        const tokenHash = hashResetToken(token);
        const user = await findUserByValidResetToken(User, tokenHash);

        if (!user) {
            return res.status(400).json({
                message: 'Invalid or expired reset link. Please request a new one.',
            });
        }

        user.password = password;
        user._passwordModified = true;
        user.resetPasswordTokenHash = '';
        user.resetPasswordExpires = null;
        await user.save();

        return res.json({
            success: true,
            message: 'Password updated successfully. You can now sign in.',
        });
    } catch (error) {
        console.error('Reset password error:', error.message || error);
        return res.status(500).json({ message: 'Server error while resetting password.' });
    }
});

// ==========================================
// GET /api/auth/me - Get current user profile
// ==========================================
router.get('/me', protect, async (req, res) => {
    try {
        const User = getUserModel();
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });
        res.set('Cache-Control', 'no-store').json({ success: true, user: user.toJSON() });
    } catch (error) {
        res.status(500).json({ message: 'Server error' });
    }
});

// ==========================================
// PUT /api/auth/profile - Update user profile
// ==========================================
router.put('/profile', protect, async (req, res) => {
    try {
        const { username } = req.body || {};
        if (
            req.body?.avatar !== undefined ||
            req.body?.banner !== undefined ||
            req.body?.avatarPublicId !== undefined ||
            req.body?.bannerPublicId !== undefined
        ) {
            return res.status(400).json({ message: 'Use the profile photo upload to change your pictures.' });
        }
        const User = getUserModel();
        const user = await User.findById(req.user._id);

        if (username) user.username = username;

        await user.save();

        res.json({
            success: true,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                avatar: user.avatar,
                banner: user.banner || '',
                role: user.role
            }
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error updating profile' });
    }
});

const MEDIA_CONFIG = {
    avatar: {
        urlField: 'avatar',
        publicIdField: 'avatarPublicId',
        folder: 'mahafort/avatars',
        limit: '256kb',
        width: 384,
        height: 384,
        quality: 82,
        limitInputPixels: 1024 * 1024,
        label: 'profile photo',
    },
    banner: {
        urlField: 'banner',
        publicIdField: 'bannerPublicId',
        folder: 'mahafort/banners',
        limit: '1mb',
        width: 1200,
        height: 400,
        quality: 84,
        limitInputPixels: 4096 * 4096,
        label: 'banner photo',
    },
};

const readAvatar = express.raw({ type: 'image/jpeg', limit: MEDIA_CONFIG.avatar.limit });
const readBanner = express.raw({ type: 'image/jpeg', limit: MEDIA_CONFIG.banner.limit });

async function saveMediaFields(User, userId, patch) {
    if (global.mongoConnected) {
        const result = await User.updateOne({ _id: userId }, { $set: patch });
        return result.matchedCount > 0;
    }
    return Boolean(User.updateMedia(userId, patch));
}

function createMediaHandlers(type) {
    const cfg = MEDIA_CONFIG[type];

    const upload = async (req, res) => {
        if (!req.is('image/jpeg') || !Buffer.isBuffer(req.body) || !req.body.length) {
            return res.status(415).json({ message: `Upload a JPEG ${cfg.label}.` });
        }

        let image;
        try {
            const input = sharp(req.body, { failOn: 'warning', limitInputPixels: cfg.limitInputPixels });
            const metadata = await input.metadata();
            if (metadata.format !== 'jpeg') {
                return res.status(415).json({ message: `Upload a valid JPEG ${cfg.label}.` });
            }
            image = await input
                .rotate()
                .resize(cfg.width, cfg.height, { fit: 'cover' })
                .jpeg({ quality: cfg.quality })
                .toBuffer();
        } catch {
            return res.status(422).json({ message: 'This photo could not be read. Try another image.' });
        }

        if (!cloudinaryService.isConfigured()) {
            return res.status(503).json({ message: 'Image upload service is not configured on the server.' });
        }

        const User = getUserModel();
        let existing;
        try {
            existing = await User.findById(req.user._id);
            if (!existing) return res.status(404).json({ message: 'User not found' });
        } catch {
            return res.status(500).json({ message: `Could not save your ${cfg.label}. Try again.` });
        }

        const oldPublicId = existing[cfg.publicIdField] || '';
        const publicId = `${type}_${req.user._id}_${Date.now()}`;
        let uploaded;

        try {
            uploaded = await cloudinaryService.uploadImage(image, { folder: cfg.folder, publicId });
        } catch (error) {
            const providerStatus = Number(error.http_code);
            console.error(`Cloudinary ${type} upload failed`, providerStatus || error.code || 'provider error');
            if ([401, 403].includes(providerStatus)) {
                return res.status(503).json({ message: 'The image provider rejected the server credentials. Contact the site administrator.' });
            }
            if ([420, 429].includes(providerStatus)) {
                return res.status(503).json({ message: 'The image provider is temporarily rate limited. Try again shortly.' });
            }
            return res.status(502).json({ message: `Could not upload your ${cfg.label}. Try again.` });
        }

        try {
            const updated = await saveMediaFields(User, req.user._id, {
                [cfg.urlField]: uploaded.url,
                [cfg.publicIdField]: uploaded.publicId,
            });
            if (!updated) {
                await cloudinaryService.deleteImage(uploaded.publicId).catch(() => {});
                return res.status(404).json({ message: 'User not found' });
            }
        } catch {
            await cloudinaryService.deleteImage(uploaded.publicId).catch(() => {});
            return res.status(500).json({ message: `Could not save your ${cfg.label}. Try again.` });
        }

        if (oldPublicId && oldPublicId !== uploaded.publicId) {
            cloudinaryService.deleteImage(oldPublicId).catch((err) => {
                console.warn(`Failed to delete previous Cloudinary ${type}:`, err.message || err);
            });
        }

        return res.set('Cache-Control', 'no-store').json({ [cfg.urlField]: uploaded.url });
    };

    const remove = async (req, res) => {
        const User = getUserModel();
        try {
            const existing = await User.findById(req.user._id);
            if (!existing) return res.status(404).json({ message: 'User not found' });

            const oldPublicId = existing[cfg.publicIdField] || '';
            const updated = await saveMediaFields(User, req.user._id, {
                [cfg.urlField]: '',
                [cfg.publicIdField]: '',
            });
            if (!updated) return res.status(404).json({ message: 'User not found' });

            if (oldPublicId) {
                cloudinaryService.deleteImage(oldPublicId).catch((err) => {
                    console.warn(`Failed to delete Cloudinary ${type}:`, err.message || err);
                });
            }

            return res.set('Cache-Control', 'no-store').json({ [cfg.urlField]: '' });
        } catch {
            return res.status(500).json({ message: `Could not remove your ${cfg.label}. Try again.` });
        }
    };

    return { upload, remove };
}

const avatarHandlers = createMediaHandlers('avatar');
const bannerHandlers = createMediaHandlers('banner');

router.put('/profile/avatar', protect, readAvatar, avatarHandlers.upload);
router.delete('/profile/avatar', protect, avatarHandlers.remove);

router.put('/profile/banner', protect, readBanner, bannerHandlers.upload);
router.delete('/profile/banner', protect, bannerHandlers.remove);

const handleMediaTooLarge = (error, req, res, next) => {
    if (error.type !== 'entity.too.large') return next(error);
    return res.status(413).json({ message: 'The prepared photo is too large. Choose a smaller image.' });
};

router.use('/profile/avatar', handleMediaTooLarge);
router.use('/profile/banner', handleMediaTooLarge);

module.exports = router;
