/**
 * @file apps/api/src/controllers/transactions.controller.js
 */

const transactionService = require('../services/transaction.service');
const { ok } = require('../utils/response');

async function list(req, res) {
  const filters = {
    type: req.query.type || undefined,
    categoryId: req.query.categoryId ? Number(req.query.categoryId) : undefined,
    walletId: req.query.walletId ? Number(req.query.walletId) : undefined,
    from: req.query.from || undefined,
    to: req.query.to || undefined,
    q: req.query.q || undefined,
    limit: req.query.limit ? Number(req.query.limit) : undefined,
    offset: req.query.offset ? Number(req.query.offset) : undefined,
  };
  ok(res, await transactionService.listTransactions(req.userId, filters));
}

async function create(req, res) {
  ok(res, await transactionService.createTransaction(req.userId, req.body), 201);
}

async function update(req, res) {
  ok(
    res,
    await transactionService.updateTransaction(
      req.userId,
      Number(req.params.id),
      req.body
    )
  );
}

async function remove(req, res) {
  ok(res, await transactionService.deleteTransaction(req.userId, Number(req.params.id)));
}

module.exports = { list, create, update, remove };