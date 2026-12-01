/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { useEffect, useMemo, useState } from "preact/hooks";
import { getStoredItem, setStoredItem } from "../fileStorage";
import { createId } from "./format";
import {
  CATEGORY_COLORS,
  type Analytics,
  type CategoryTotal,
  type DailyTotal,
  type Expense
} from "./types";

const STORAGE_KEY = "expense-tracker.expenses.v1";

function loadExpenses(): Expense[] {
  try {
    const raw = getStoredItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Expense =>
        item &&
        typeof item.id === "string" &&
        typeof item.description === "string" &&
        typeof item.amount === "number" &&
        typeof item.category === "string" &&
        typeof item.date === "string"
    );
  } catch {
    return [];
  }
}

export type NewExpense = Omit<Expense, "id">;

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>(loadExpenses);

  useEffect(() => {
    try {
      setStoredItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch {
      // Ignore write failures (e.g. storage disabled / quota exceeded).
    }
  }, [expenses]);

  const add = (expense: NewExpense) => {
    setExpenses((prev) => [{ id: createId(), ...expense }, ...prev]);
  };

  const remove = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  const analytics = useMemo<Analytics>(() => computeAnalytics(expenses), [
    expenses
  ]);

  return { expenses, analytics, add, remove };
}

function computeAnalytics(expenses: Expense[]): Analytics {
  const count = expenses.length;
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const average = count === 0 ? 0 : total / count;

  const categoryMap = new Map<string, number>();
  const dailyMap = new Map<string, number>();
  for (const e of expenses) {
    categoryMap.set(e.category, (categoryMap.get(e.category) ?? 0) + e.amount);
    dailyMap.set(e.date, (dailyMap.get(e.date) ?? 0) + e.amount);
  }

  const byCategory: CategoryTotal[] = Array.from(categoryMap.entries())
    .map(([category, catTotal]) => ({
      category,
      total: catTotal,
      color: CATEGORY_COLORS[category] ?? CATEGORY_COLORS.Other
    }))
    .sort((a, b) => b.total - a.total);

  const daily: DailyTotal[] = Array.from(dailyMap.entries())
    .map(([date, dayTotal]) => ({ date, total: dayTotal }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    total,
    count,
    average,
    byCategory,
    topCategory: byCategory.length > 0 ? byCategory[0] : null,
    daily
  };
}