/**
 * @file apps/api/src/services/wallet.service.js
 */

const walletModel = require('../models/wallet.model');
const { httpError } = require('../utils/response');
const { ERROR_CODES } = require('../config/constants');

async function listWallets(userId, opts = {}) {
  return walletModel.list(userId, Boolean(opts.includeArchived));
}

async function getWallet(userId, id) {
  const w = await walletModel.findById(userId, id);
  if (!w) throw httpError('Wallet not found', ERROR_CODES.NOT_FOUND, 404);
  return w;
}

async function createWallet(userId, data) {
  const name = String(data.name || '').trim();
  if (!name) throw httpError('Wallet name is required', ERROR_CODES.VALIDATION_ERROR, 400);
  if (name.length > 60) throw httpError('Wallet name is too long', ERROR_CODES.VALIDATION_ERROR, 400);
  try {
    return await walletModel.create(userId, {
      name,
      color: data.color || '#0088FF',
      icon: data.icon || 'wallet',
      initialBalance: Number(data.initialBalance) || 0,
    });
  } catch (error) {
    if (error.code === '23505') {
      throw httpError('A wallet with that name already exists', ERROR_CODES.CONFLICT, 409);
    }
    throw error;
  }
}

async function updateWallet(userId, id, patch) {
  if (patch.name !== undefined) {
    const name = String(patch.name).trim();
    if (!name) throw httpError('Wallet name is required', ERROR_CODES.VALIDATION_ERROR, 400);
    patch = { ...patch, name };
  }
  const updated = await walletModel.update(userId, id, patch);
  if (!updated) throw httpError('Wallet not found', ERROR_CODES.NOT_FOUND, 404);
  return updated;
}

module.exports = { listWallets, getWallet, createWallet, updateWallet };