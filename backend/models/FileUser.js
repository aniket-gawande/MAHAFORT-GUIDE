const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

// JSON file path for storing users
const USERS_FILE = require('../runtimeData')('users.json');

// Ensure data directory and file exist
const ensureFile = () => {
    const dir = path.dirname(USERS_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
    }
};

// Read all users from JSON
const readUsers = () => {
    ensureFile();
    const data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data);
};

// Write users to JSON
const writeUsers = (users) => {
    ensureFile();
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
};

// Generate a simple unique ID
const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 10);
};

class FileUser {
    constructor(data) {
        this._id = data._id || generateId();
        this.username = data.username;
        this.email = data.email?.toLowerCase();
        this.password = data.password || null;
        this.avatar = data.avatar || '';
        this.avatarPublicId = data.avatarPublicId || '';
        this.banner = data.banner || '';
        this.bannerPublicId = data.bannerPublicId || '';
        this.role = data.role || 'warrior';
        this.googleId = data.googleId || null;
        this.authProvider = data.authProvider || 'local';
        this.fortsVisited = data.fortsVisited || [];
        this.resetPasswordTokenHash = data.resetPasswordTokenHash || '';
        this.resetPasswordExpires = data.resetPasswordExpires || null;
        this.createdAt = data.createdAt || new Date().toISOString();
    }

    async comparePassword(candidatePassword) {
        if (!this.password) return false;
        return await bcrypt.compare(candidatePassword, this.password);
    }

    toJSON() {
        const obj = { ...this };
        delete obj.password;
        delete obj.avatarPublicId;
        delete obj.bannerPublicId;
        delete obj.resetPasswordTokenHash;
        delete obj.resetPasswordExpires;
        return obj;
    }

    async save() {
        const users = readUsers();
        const index = users.findIndex(u => u._id === this._id);
        
        // Hash password if it was modified and exists
        if (this._passwordModified && this.password) {
            const salt = await bcrypt.genSalt(12);
            this.password = await bcrypt.hash(this.password, salt);
            this._passwordModified = false;
        }

        const userData = {
            _id: this._id,
            username: this.username,
            email: this.email,
            password: this.password,
            avatar: this.avatar,
            avatarPublicId: this.avatarPublicId,
            banner: this.banner,
            bannerPublicId: this.bannerPublicId,
            role: this.role,
            googleId: this.googleId,
            authProvider: this.authProvider,
            fortsVisited: this.fortsVisited,
            resetPasswordTokenHash: this.resetPasswordTokenHash,
            resetPasswordExpires: this.resetPasswordExpires,
            createdAt: this.createdAt
        };

        if (index >= 0) {
            users[index] = userData;
        } else {
            users.push(userData);
        }

        writeUsers(users);
        return this;
    }

    static updateMedia(id, patch) {
        const users = readUsers();
        const user = users.find(row => row._id === id);
        if (!user) return null;
        if (Object.prototype.hasOwnProperty.call(patch, 'avatar')) user.avatar = patch.avatar;
        if (Object.prototype.hasOwnProperty.call(patch, 'avatarPublicId')) user.avatarPublicId = patch.avatarPublicId;
        if (Object.prototype.hasOwnProperty.call(patch, 'banner')) user.banner = patch.banner;
        if (Object.prototype.hasOwnProperty.call(patch, 'bannerPublicId')) user.bannerPublicId = patch.bannerPublicId;
        writeUsers(users);
        return new FileUser(user);
    }

    static updateAvatar(id, avatar, avatarPublicId = '') {
        return Boolean(FileUser.updateMedia(id, { avatar, avatarPublicId }));
    }

    static findByResetTokenHash(tokenHash) {
        if (!tokenHash) return null;
        const users = readUsers();
        const now = Date.now();
        const match = users.find(u =>
            u.resetPasswordTokenHash === tokenHash &&
            u.resetPasswordExpires &&
            new Date(u.resetPasswordExpires).getTime() > now
        );
        return match ? new FileUser(match) : null;
    }

    static async findOne(query) {
        const users = readUsers();
        
        if (query.$or) {
            // Handle $or queries
            return users.map(u => new FileUser(u)).find(user => 
                query.$or.some(condition => {
                    return Object.entries(condition).every(([key, value]) => user[key] === value);
                })
            ) || null;
        }

        // Handle simple queries
        const match = users.find(u => {
            return Object.entries(query).every(([key, value]) => {
                if (key === 'email') return u[key]?.toLowerCase() === value?.toLowerCase();
                return u[key] === value;
            });
        });

        return match ? new FileUser(match) : null;
    }

    static findById(id) {
        // Return a query-like object that supports .select() chaining like Mongoose
        const query = {
            _id: id,
            _excludeFields: [],
            select(fields) {
                if (typeof fields === 'string') {
                    fields.split(' ').forEach(f => {
                        if (f.startsWith('-')) {
                            this._excludeFields.push(f.substring(1));
                        }
                    });
                }
                return this;
            },
            then(resolve, reject) {
                try {
                    const users = readUsers();
                    const match = users.find(u => u._id === id);
                    if (!match) return resolve(null);
                    const user = new FileUser(match);
                    // Remove excluded fields
                    this._excludeFields.forEach(field => {
                        delete user[field];
                    });
                    resolve(user);
                } catch (err) {
                    reject(err);
                }
            }
        };
        return query;
    }

    static async create(data) {
        // Hash password before storing
        if (data.password) {
            const salt = await bcrypt.genSalt(12);
            data.password = await bcrypt.hash(data.password, salt);
        }

        const user = new FileUser(data);
        const users = readUsers();

        // Check for duplicate email or username
        const duplicate = users.find(u => 
            u.email?.toLowerCase() === user.email?.toLowerCase() || 
            u.username === user.username
        );
        if (duplicate) {
            if (duplicate.email?.toLowerCase() === user.email?.toLowerCase()) {
                throw new Error('Email already registered');
            }
            throw new Error('Username already taken');
        }

        const userData = {
            _id: user._id,
            username: user.username,
            email: user.email,
            password: user.password || data.password,
            avatar: user.avatar,
            avatarPublicId: user.avatarPublicId,
            banner: user.banner,
            bannerPublicId: user.bannerPublicId,
            role: user.role,
            googleId: user.googleId,
            authProvider: user.authProvider,
            fortsVisited: user.fortsVisited,
            resetPasswordTokenHash: user.resetPasswordTokenHash,
            resetPasswordExpires: user.resetPasswordExpires,
            createdAt: user.createdAt
        };

        users.push(userData);
        writeUsers(users);

        return new FileUser(userData);
    }
}

module.exports = FileUser;
