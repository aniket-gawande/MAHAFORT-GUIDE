const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const express = require('express');

test('forgot-password and reset-password flow works securely with hashed single-use tokens', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mahafort-reset-'));
    const prevVolume = process.env.RAILWAY_VOLUME_MOUNT_PATH;
    const prevJwt = process.env.JWT_SECRET;
    const prevFrontend = process.env.FRONTEND_URL;
    process.env.RAILWAY_VOLUME_MOUNT_PATH = directory;
    process.env.JWT_SECRET = 'test-secret-for-reset-flow-only';
    process.env.FRONTEND_URL = 'https://mahafort.example';
    global.mongoConnected = false;

    const sentResetEmails = [];
    const sentGoogleNotices = [];
    let configured = false;
    let shouldFailSend = false;

    const emailServicePath = require.resolve('../services/emailService');
    const authRoutesPath = require.resolve('../routes/authRoutes');
    const fileUserPath = require.resolve('../models/FileUser');
    const runtimeDataPath = require.resolve('../runtimeData');

    delete require.cache[emailServicePath];
    delete require.cache[authRoutesPath];
    delete require.cache[fileUserPath];
    delete require.cache[runtimeDataPath];

    require.cache[emailServicePath] = {
        id: emailServicePath,
        filename: emailServicePath,
        loaded: true,
        exports: {
            isConfigured: () => configured,
            sendPasswordResetEmail: async (payload) => {
                if (shouldFailSend) throw new Error('SMTP down');
                sentResetEmails.push(payload);
            },
            sendGoogleAccountNoticeEmail: async (payload) => {
                sentGoogleNotices.push(payload);
            },
        },
    };

    const FileUser = require('../models/FileUser');
    const authRoutes = require('../routes/authRoutes');

    const localUser = await FileUser.create({
        username: 'tanaji',
        email: 'tanaji@example.com',
        password: 'OldPassword1',
        authProvider: 'local',
    });
    await FileUser.create({
        username: 'baji_google',
        email: 'baji@example.com',
        googleId: 'google-123',
        authProvider: 'google',
    });

    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    const server = await new Promise(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const base = `http://127.0.0.1:${server.address().port}/api/auth`;

    const post = async (url, body) => {
        const res = await fetch(`${base}${url}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        return { status: res.status, data: await res.json() };
    };

    try {
        // 1. Service unconfigured -> 503
        const unconfiguredRes = await post('/forgot-password', { email: 'tanaji@example.com' });
        assert.equal(unconfiguredRes.status, 503);

        configured = true;

        // 2. Invalid email -> 400
        const badEmailRes = await post('/forgot-password', { email: 'not-an-email' });
        assert.equal(badEmailRes.status, 400);

        // 3. Unknown email -> identical generic 200 and no email sent
        const unknownRes = await post('/forgot-password', { email: 'nobody@example.com' });
        assert.equal(unknownRes.status, 200);
        assert.equal(sentResetEmails.length, 0);

        // 4. Google-only account -> generic 200 and Google notice email sent
        const googleRes = await post('/forgot-password', { email: 'baji@example.com' });
        assert.equal(googleRes.status, 200);
        assert.equal(sentResetEmails.length, 0);
        assert.equal(sentGoogleNotices.length, 1);
        assert.equal(sentGoogleNotices[0].to, 'baji@example.com');

        // 5. Email send failure rolls back stored reset token
        shouldFailSend = true;
        const failSendRes = await post('/forgot-password', { email: 'tanaji@example.com' });
        assert.equal(failSendRes.status, 502);
        const afterFail = await FileUser.findOne({ email: 'tanaji@example.com' });
        assert.equal(afterFail.resetPasswordTokenHash, '');
        assert.equal(afterFail.resetPasswordExpires, null);

        // 6. Valid local account -> sends link & stores ONLY SHA-256 hash
        shouldFailSend = false;
        const okRes = await post('/forgot-password', { email: 'tanaji@example.com' });
        assert.equal(okRes.status, 200);
        assert.equal(okRes.data.message, unknownRes.data.message);
        assert.equal(sentResetEmails.length, 1);

        const resetUrl = new URL(sentResetEmails[0].resetUrl);
        assert.equal(resetUrl.origin, 'https://mahafort.example');
        assert.equal(resetUrl.pathname, '/reset-password');
        const rawToken = resetUrl.searchParams.get('token');
        assert.match(rawToken, /^[a-f0-9]{64}$/);

        const stored = await FileUser.findOne({ email: 'tanaji@example.com' });
        const expectedHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        assert.equal(stored.resetPasswordTokenHash, expectedHash);
        assert.notEqual(stored.resetPasswordTokenHash, rawToken);
        assert.equal('resetPasswordTokenHash' in stored.toJSON(), false);
        assert.equal('resetPasswordExpires' in stored.toJSON(), false);

        // 7. Malformed / wrong token / short password rejected
        assert.equal((await post('/reset-password', { token: 'short', password: 'NewPassword1' })).status, 400);
        assert.equal((await post('/reset-password', { token: 'a'.repeat(64), password: 'NewPassword1' })).status, 400);
        assert.equal((await post('/reset-password', { token: rawToken, password: '123' })).status, 400);

        // 8. Valid reset updates password, clears token, allows login with new password only
        const resetRes = await post('/reset-password', { token: rawToken, password: 'NewPassword1' });
        assert.equal(resetRes.status, 200);

        const updated = await FileUser.findById(localUser._id);
        assert.equal(updated.resetPasswordTokenHash, '');
        assert.equal(updated.resetPasswordExpires, null);

        const oldLogin = await post('/login', { email: 'tanaji@example.com', password: 'OldPassword1' });
        assert.equal(oldLogin.status, 401);
        const newLogin = await post('/login', { email: 'tanaji@example.com', password: 'NewPassword1' });
        assert.equal(newLogin.status, 200);
        assert.equal(newLogin.data.success, true);

        // 9. Reusing the same token fails
        const reuseRes = await post('/reset-password', { token: rawToken, password: 'AnotherPassword1' });
        assert.equal(reuseRes.status, 400);

        // 10. Expired token fails
        const expiredRaw = crypto.randomBytes(32).toString('hex');
        const expiredUser = await FileUser.findOne({ email: 'tanaji@example.com' });
        expiredUser.resetPasswordTokenHash = crypto.createHash('sha256').update(expiredRaw).digest('hex');
        expiredUser.resetPasswordExpires = new Date(Date.now() - 1000);
        await expiredUser.save();
        assert.equal((await post('/reset-password', { token: expiredRaw, password: 'AnotherPassword1' })).status, 400);
    } finally {
        server.close();
        delete require.cache[emailServicePath];
        delete require.cache[authRoutesPath];
        delete require.cache[fileUserPath];
        delete require.cache[runtimeDataPath];
        if (prevVolume === undefined) delete process.env.RAILWAY_VOLUME_MOUNT_PATH;
        else process.env.RAILWAY_VOLUME_MOUNT_PATH = prevVolume;
        if (prevJwt === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = prevJwt;
        if (prevFrontend === undefined) delete process.env.FRONTEND_URL;
        else process.env.FRONTEND_URL = prevFrontend;
        fs.rmSync(directory, { recursive: true, force: true });
    }
});
