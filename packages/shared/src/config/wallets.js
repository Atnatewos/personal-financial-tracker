/**
 * Default wallets seeded for a new installation. Users can add/remove wallets
 * later; these are only initial rows.
 */

const defaultWallets = [
  { key: 'cash', name: 'Cash', color: '#10B981', icon: 'banknote', initialBalance: 0 },
  { key: 'telebirr', name: 'Telebirr', color: '#0088FF', icon: 'smartphone', initialBalance: 0 },
  { key: 'cbe', name: 'CBE Bank', color: '#F25C05', icon: 'landmark', initialBalance: 0 },
];

module.exports = { defaultWallets };