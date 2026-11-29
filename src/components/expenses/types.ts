/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */

export type Expense = {
  id: string;
  description: string;
  amount: number;
  category: string;
  /** ISO date string, YYYY-MM-DD */
  date: string;
};

export const CATEGORIES = [
  "Food",
  "Transport",
  "Bills",
  "Shopping",
  "Health",
  "Entertainment",
  "Other"
] as const;

/** Fixed color palette used for category bars, keyed by category label. */
export const CATEGORY_COLORS: Record<string, string> = {
  Food: "#e8833a",
  Transport: "#2e9bd6",
  Bills: "#6c5ce7",
  Shopping: "#d6336c",
  Health: "#20a39e",
  Entertainment: "#f2b705",
  Other: "#8a94a6"
};

export const CURRENCY_LOCALE = "en-IN";
export const CURRENCY_CODE = "INR";

export type CategoryTotal = {
  category: string;
  total: number;
  color: string;
};

export type DailyTotal = {
  /** ISO date string, YYYY-MM-DD */
  date: string;
  total: number;
};

export type Analytics = {
  total: number;
  count: number;
  average: number;
  byCategory: CategoryTotal[];
  topCategory: CategoryTotal | null;
  daily: DailyTotal[];
};