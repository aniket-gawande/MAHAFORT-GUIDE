const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const express = require('express');
const sharp = require('sharp');

test('an account can upload, replace, retrieve and remove only its own avatar and banner via Cloudinary', async () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'mahafort-media-'));
    process.env.RAILWAY_VOLUME_MOUNT_PATH = directory;
    global.mongoConnected = false;

    const uploadedAssets = new Map();
    const deletedPublicIds = [];
    let configured = true;

    const servicePath = require.resolve('../services/cloudinaryService');
    const authRoutesPath = require.resolve('../routes/authRoutes');
    const fileUserPath = require.resolve('../models/FileUser');
    delete require.cache[servicePath];
    delete require.cache[authRoutesPath];
    delete require.cache[fileUserPath];

    require.cache[servicePath] = {
        id: servicePath,
        filename: servicePath,
        loaded: true,
        exports: {
            isConfigured: () => configured,
            uploadImage: async (buffer, { folder, publicId }) => {
                const fullPublicId = `${folder}/${publicId}`;
                const meta = await sharp(buffer).metadata();
                uploadedAssets.set(fullPublicId, { buffer, meta });
                return {
                    url: `https://res.cloudinary.com/demo/image/upload/v1/${fullPublicId}.jpg`,
                    publicId: fullPublicId,
                };
            },
            deleteImage: async (publicId) => {
                deletedPublicIds.push(publicId);
                return uploadedAssets.delete(publicId);
            },
        },
    };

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

        async function me(session) {
            const result = await fetch(base + '/me', { headers: { Authorization: 'Bearer ' + session } });
            assert.equal(result.status, 200);
            return (await result.json()).user;
        }

        const token = await register('media-owner');
        const other = await register('other-account');
        const smallImg = sharp({ create: { width: 24, height: 16, channels: 3, background: '#aa3311' } });
        const avatarJpeg = await smallImg.clone().jpeg().toBuffer();
        const bannerJpeg = await sharp({ create: { width: 1400, height: 600, channels: 3, background: '#335577' } }).jpeg().toBuffer();
        const png = await smallImg.png().toBuffer();

        const avatarUrl = base + '/profile/avatar';
        const bannerUrl = base + '/profile/banner';
        const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'image/jpeg' };

        // Auth, type, and size checks
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: avatarJpeg })).status, 401);
        assert.equal((await fetch(bannerUrl, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: bannerJpeg })).status, 401);
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers, body: png })).status, 415);
        assert.equal((await fetch(bannerUrl, { method: 'PUT', headers, body: png })).status, 415);
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers, body: Buffer.alloc(257 * 1024) })).status, 413);
        assert.equal((await fetch(bannerUrl, { method: 'PUT', headers, body: Buffer.alloc(1025 * 1024) })).status, 413);

        // Unconfigured Cloudinary returns 503
        configured = false;
        assert.equal((await fetch(avatarUrl, { method: 'PUT', headers, body: avatarJpeg })).status, 503);
        assert.equal((await fetch(bannerUrl, { method: 'PUT', headers, body: bannerJpeg })).status, 503);
        configured = true;

        // Avatar upload, crop check, privacy, replacement cleanup, and deletion
        const avRes1 = await fetch(avatarUrl, { method: 'PUT', headers, body: avatarJpeg });
        assert.equal(avRes1.status, 200);
        const { avatar: firstAvatar } = await avRes1.json();
        assert.match(firstAvatar, /^https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/.*mahafort\/avatars\//);

        const [firstKey, firstAsset] = [...uploadedAssets.entries()][0];
        assert.equal(firstAsset.meta.format, 'jpeg');
        assert.equal(firstAsset.meta.width, 384);
        assert.equal(firstAsset.meta.height, 384);

        const owner1 = await me(token);
        assert.equal(owner1.avatar, firstAvatar);
        assert.equal(owner1.avatarPublicId, undefined);
        assert.equal((await me(other)).avatar, '');

        // Direct JSON tampering blocked
        assert.equal((await fetch(base + '/profile', {
            method: 'PUT',
            headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
            body: JSON.stringify({ banner: 'https://evil.example/x.jpg' }),
        })).status, 400);

        // Wait briefly so timestamped public_id differs on replace
        await new Promise(resolve => setTimeout(resolve, 10));
        const avRes2 = await fetch(avatarUrl, { method: 'PUT', headers, body: avatarJpeg });
        assert.equal(avRes2.status, 200);
        const { avatar: secondAvatar } = await avRes2.json();
        assert.notEqual(secondAvatar, firstAvatar);
        assert.ok(deletedPublicIds.includes(firstKey), 'previous avatar should be deleted on replace');

        // Banner upload, 1200x400 crop, privacy, and deletion
        const banRes = await fetch(bannerUrl, { method: 'PUT', headers, body: bannerJpeg });
        assert.equal(banRes.status, 200);
        const { banner } = await banRes.json();
        assert.match(banner, /^https:\/\/res\.cloudinary\.com\/demo\/image\/upload\/.*mahafort\/banners\//);

        const bannerEntry = [...uploadedAssets.entries()].find(([k]) => k.includes('mahafort/banners/'));
        assert.ok(bannerEntry);
        assert.equal(bannerEntry[1].meta.format, 'jpeg');
        assert.equal(bannerEntry[1].meta.width, 1200);
        assert.equal(bannerEntry[1].meta.height, 400);

        const owner2 = await me(token);
        assert.equal(owner2.banner, banner);
        assert.equal(owner2.bannerPublicId, undefined);
        assert.equal((await me(other)).banner, '');

        // Delete both
        assert.equal((await fetch(avatarUrl, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })).status, 200);
        assert.equal((await fetch(bannerUrl, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })).status, 200);
        await new Promise(resolve => setTimeout(resolve, 30));

        const ownerFinal = await me(token);
        assert.equal(ownerFinal.avatar, '');
        assert.equal(ownerFinal.banner, '');
        assert.ok(deletedPublicIds.includes(bannerEntry[0]), 'banner should be deleted from Cloudinary');
    } finally {
        delete require.cache[servicePath];
        delete require.cache[authRoutesPath];
        delete require.cache[fileUserPath];
        await new Promise(resolve => server.close(resolve));
        fs.rmSync(path.join(directory, 'users.json'), { force: true });
        fs.rmdirSync(directory);
    }
});
