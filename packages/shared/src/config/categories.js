/**
 * Default categories seeded for a new installation.
 * `budget` is the default monthly cap in ETB (0 = no cap).
 */

const defaultExpenseCategories = [
  { key: 'food', label: 'Food & Coffee', icon: 'utensils', color: '#F25C05', budget: 6000 },
  { key: 'transport', label: 'Transport', icon: 'car', color: '#0088FF', budget: 4000 },
  { key: 'rent', label: 'Rent & Bills', icon: 'home', color: '#8B5CF6', budget: 12000 },
  { key: 'phone', label: 'Phone & Data', icon: 'wifi', color: '#06B6D4', budget: 1500 },
  { key: 'family', label: 'Family', icon: 'users', color: '#EC4899', budget: 5000 },
  { key: 'health', label: 'Health', icon: 'heart-pulse', color: '#EF4444', budget: 2000 },
  { key: 'shopping', label: 'Shopping', icon: 'shopping-bag', color: '#EAB308', budget: 3500 },
  { key: 'other', label: 'Other', icon: 'more-horizontal', color: '#94A3B8', budget: 2000 },
];

const defaultIncomeCategories = [
  { key: 'salary', label: 'Salary', icon: 'briefcase', color: '#10B981' },
  { key: 'side_income', label: 'Side Income', icon: 'trending-up', color: '#0088FF' },
  { key: 'gift', label: 'Gift / Bonus', icon: 'gift', color: '#F25C05' },
  { key: 'other_income', label: 'Other', icon: 'plus-circle', color: '#94A3B8' },
];

module.exports = { defaultExpenseCategories, defaultIncomeCategories };