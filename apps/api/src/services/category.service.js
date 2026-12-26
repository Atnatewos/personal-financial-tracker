/**
 * @file apps/api/src/services/category.service.js
 */

const categoryModel = require('../models/category.model');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');

async function listCategories(userId, kind) {
  if (kind && !['income', 'expense'].includes(kind)) {
    throw httpError('Invalid category kind', ERROR_CODES.VALIDATION_ERROR, 400);
  }
  return categoryModel.list(userId, kind);
}

module.exports = { listCategories };