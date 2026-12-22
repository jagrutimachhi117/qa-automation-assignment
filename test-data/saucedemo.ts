import type { Customer } from '../pages/saucedemo/checkout.page';

export const products = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
  fleeceJacket: 'Sauce Labs Fleece Jacket',
} as const;

export const PRODUCT_COUNT = 6;
export const TAX_RATE = 0.08;

export const customer: Customer = { firstName: 'Ada', lastName: 'Lovelace', postalCode: '560001' };
