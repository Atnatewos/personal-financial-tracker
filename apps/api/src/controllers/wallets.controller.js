/**
 * @file apps/api/src/controllers/wallets.controller.js
 */

const walletService = require('../services/wallet.service');
const { ok } = require('../utils/response');

async function list(req, res) {
  ok(res, await walletService.listWallets(req.userId, {
    includeArchived: req.query.includeArchived === 'true',
  }));
}
async function create(req, res) {
  ok(res, await walletService.createWallet(req.userId, req.body), 201);
}
async function update(req, res) {
  ok(res, await walletService.updateWallet(req.userId, Number(req.params.id), req.body));
}

module.exports = { list, create, update };