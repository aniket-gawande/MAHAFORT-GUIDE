const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

function readFort(file, id) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return {
    ...data,
    _id: id,
    description: data.description || data.summary,
    location: typeof data.location === 'string'
      ? { district: data.district, state: 'Maharashtra', label: data.location }
      : data.location,
  };
}

// Load fort data from JSON files
const loadFortData = () => {
  const fortsDir = path.join(__dirname, '../data/forts');
  const fortFiles = fs.readdirSync(fortsDir).filter(file => file.endsWith('.json'));

  return fortFiles.map(file => readFort(path.join(fortsDir, file), path.basename(file, '.json')));
};

// GET all forts (supports pagination via ?page=1&limit=15)
router.get('/', (req, res) => {
  try {
    const forts = loadFortData();
    const { page, limit } = req.query;

    // If pagination params are provided, return paginated response
    if (page || limit) {
      const pageNum = Math.max(1, parseInt(page) || 1);
      const limitNum = Math.max(1, Math.min(100, parseInt(limit) || 15));
      const totalCount = forts.length;
      const totalPages = Math.ceil(totalCount / limitNum);
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      const paginatedForts = forts.slice(startIndex, endIndex);

      return res.json({
        forts: paginatedForts,
        totalCount,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasMore: pageNum < totalPages
      });
    }

    // No pagination params — return all forts (backward compatible)
    res.json(forts);
  } catch (error) {
    res.status(500).json({ message: 'Error loading forts', error: error.message });
  }
});

// GET single fort by ID
router.get('/:id', (req, res) => {
  try {
    const fortId = req.params.id;
    if (!/^[a-z0-9_-]+$/i.test(fortId)) return res.status(404).json({ message: 'Fort not found' });
    const fortPath = path.join(__dirname, '../data/forts', `${fortId}.json`);

    if (!fs.existsSync(fortPath)) {
      return res.status(404).json({ message: 'Fort not found' });
    }

    res.json(readFort(fortPath, fortId));
  } catch (error) {
    res.status(500).json({ message: 'Error loading fort', error: error.message });
  }
});

module.exports = router;