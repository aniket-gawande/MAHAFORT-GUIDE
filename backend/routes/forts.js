const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const fallback = require('../data/fort-catalogue-fallback.json');
const aliases = new Map([['janjira', 'murud_janjira'], ['murud-janjira', 'murud_janjira']]);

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

// Dedicated records take precedence over records copied from the site's existing catalogue.
const fortsDir = path.join(__dirname, '../data/forts');
const catalogue = new Map(fallback.map(fort => [fort._id, fort]));
for (const file of fs.readdirSync(fortsDir).filter(name => name.endsWith('.json'))) {
  const id = path.basename(file, '.json');
  catalogue.set(id, readFort(path.join(fortsDir, file), id));
}
const forts = [...catalogue.values()].sort((left, right) => left._id.localeCompare(right._id));

// GET all forts (supports pagination via ?page=1&limit=15)
router.get('/', (req, res) => {
  try {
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
    const key = req.params.id.toLowerCase();
    const fort = catalogue.get(aliases.get(key) || key);
    if (!fort) {
      return res.status(404).json({ message: 'Fort not found' });
    }

    res.json(fort);
  } catch (error) {
    res.status(500).json({ message: 'Error loading fort', error: error.message });
  }
});

module.exports = router;
