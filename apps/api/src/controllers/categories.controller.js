/**
 * @file apps/api/src/controllers/categories.controller.js
 */

const categoryService = require('../services/category.service');
const { ok } = require('../utils/response');

async function list(req, res) {
  ok(res, await categoryService.listCategories(req.userId, req.query.kind));
}

module.exports = { list };