const { customAlphabet } = require('nanoid');
const alphabet = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no ambiguous chars (0/O, 1/I)
const nano = customAlphabet(alphabet, 6);

const PREFIXES = { service: 'VSR', class: 'VCA', team: 'VTA' };

function generateApplicationId(type) {
  const prefix = PREFIXES[type] || 'VAP';
  return `${prefix}-${nano()}`;
}

module.exports = { generateApplicationId };
