const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { upload } = require('../middleware/upload');
const { buildUploadedFileUrl, inferMediaType } = require('../services/storageService');
const ApiError = require('../utils/ApiError');

router.post('/', protect, upload.single('file'), (req, res, next) => {
  if (!req.file) {
    return next(new ApiError(400, 'No file uploaded.'));
  }
  res.status(201).json({
    success: true,
    data: {
      url: buildUploadedFileUrl(req, req.file),
      mediaType: inferMediaType(req.file.mimetype),
      originalName: req.file.originalname,
      size: req.file.size
    }
  });
});

module.exports = router;

