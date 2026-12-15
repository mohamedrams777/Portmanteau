const path = require('path');

function buildUploadedFileUrl(req, file) {
  if (!file) return '';
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  return `${baseUrl}/uploads/${path.basename(file.path)}`;
}

function inferMediaType(mimetype = '') {
  if (mimetype.startsWith('video/')) return 'video';
  if (mimetype.startsWith('image/')) return 'image';
  return 'document';
}

module.exports = { buildUploadedFileUrl, inferMediaType };

