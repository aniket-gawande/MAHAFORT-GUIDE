const fs = require('node:fs');
const path = require('node:path');

module.exports = function runtimeFile(name) {
  const directory = process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
  fs.mkdirSync(directory, { recursive: true });
  return path.join(directory, name);
};
