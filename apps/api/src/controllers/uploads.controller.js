/**
 * Uploads controller — issues Cloudinary signed uploads.
 */

const cloudinaryService = require('../services/cloudinary.service');
const { ok } = require('../utils/response');

async function sign(req, res) {
  const result = cloudinaryService.signUpload({ folder: req.body && req.body.folder });
  ok(res, result);
}

module.exports = { sign };