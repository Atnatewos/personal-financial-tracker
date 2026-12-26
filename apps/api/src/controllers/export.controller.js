/**
 * @file apps/api/src/controllers/export.controller.js
 */

const csvService = require('../services/csv.service');

async function csv(req, res) {
  const { csv: content, filename } = await csvService.exportTransactionsCsv(req.userId, {
    from: req.query.from || undefined,
    to: req.query.to || undefined,
  });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
}

module.exports = { csv };