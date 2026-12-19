const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const express = require('express');
const sharp = require('sharp');

test('an account can upload, retrieve and remove only its own processed profile photo', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mahafort-avatar-'));
    process.env.RAILWAY_VOLUME_MOUNT_PATH = directory;
    global.mongoConnected = false;
    const app = express();
    app.use(express.json({ limit: '16kb' }));
    app.use('/api/auth', require('../routes/authRoutes'));
    const server = await new Promise(resolve => {
        const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
    });
    const base = 'http://127.0.0.1:' + server.address().port + '/api/auth';

    try {
        async function register(username) {
            const response = await fetch(base + '/register', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email: username + '@example.test', password: 'test-profile-password' }),
            });
            assert.equal(response.status, 201);
            return (await response.json()).token;
        }

        const token = await register('avatar-owner');
        const other = await register('other-account');
        const image = sharp({ create: { width: 24, height: 16, channels: 3, background: '#aa3311' } });
        const jpeg = await image.clone().jpeg().toBuffer();
        const png = await image.png().toBuffer();
        const avatarUrl = base + '/profile/avatar';
        const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'image/jpeg' };

        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: jpeg })).status, 401);
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers, body: png })).status, 415);
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers, body: Buffer.alloc(257 * 1024) })).status, 413);

        const response = await fetch(avatarUrl, { method: 'PUT', headers, body: jpeg });
        assert.equal(response.status, 200);
        const { avatar } = await response.json();
        const verified = await sharp(Buffer.from(avatar.split(',')[1], 'base64')).metadata();
        assert.equal(verified.format, 'jpeg');
        assert.equal(verified.width, 384);
        assert.equal(verified.height, 384);

        async function me(session) {
            const result = await fetch(base + '/me', { headers: { Authorization: 'Bearer ' + session } });
            assert.equal(result.status, 200);
            return (await result.json()).user;
        }

        assert.equal((await me(token)).avatar, avatar);
        assert.equal((await me(other)).avatar, '');
        const removed = await fetch(avatarUrl, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } });
        assert.equal(removed.status, 200);
        assert.equal((await me(token)).avatar, '');
    } finally {
        await new Promise(resolve => server.close(resolve));
        fs.rmSync(path.join(directory, 'users.json'), { force: true });
        fs.rmdirSync(directory);
    }
});
