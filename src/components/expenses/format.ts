/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { CURRENCY_CODE, CURRENCY_LOCALE } from "./types";

const currencyFormatter = new Intl.NumberFormat(CURRENCY_LOCALE, {
  style: "currency",
  currency: CURRENCY_CODE,
  maximumFractionDigits: 2
});

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount);
}

/** Returns today's date as an ISO string (YYYY-MM-DD) in local time. */
export function todayIso(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

/** Formats an ISO date string (YYYY-MM-DD) for display, e.g. "27 Nov". */
export function formatDay(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(CURRENCY_LOCALE, {
    day: "numeric",
    month: "short"
  });
}

/** Generates a reasonably unique id for an expense. */
export function createId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}