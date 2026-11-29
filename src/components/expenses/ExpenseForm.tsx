/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useState } from "preact/hooks";
// Side-effect imports register the oj-c custom elements and load their JSX types.
import "oj-c/input-text";
import "oj-c/input-number";
import "oj-c/input-date-picker";
import "oj-c/radioset";
import "oj-c/button";
import { todayIso } from "./format";
import { CATEGORIES } from "./types";
import type { NewExpense } from "./useExpenses";

type Props = Readonly<{
  onAdd: (expense: NewExpense) => void;
}>;

const CATEGORY_OPTIONS = CATEGORIES.map((category) => ({
  value: category,
  label: category
}));

export function ExpenseForm({ onAdd }: Props) {
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number | null>(null);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [date, setDate] = useState<string>(todayIso());

  const canSubmit =
    description.trim().length > 0 && amount !== null && amount > 0;

  const reset = () => {
    setDescription("");
    setAmount(null);
    setCategory(CATEGORIES[0]);
    setCustomCategory("");
    setDate(todayIso());
  };

  const submit = () => {
    if (!canSubmit || amount === null) return;
    const resolvedCategory =
      category === "Other"
        ? customCategory.trim() || "Other"
        : category;
    onAdd({
      description: description.trim(),
      amount,
      category: resolvedCategory,
      date: date || todayIso()
    });
    reset();
  };

  return (
    <div class="expense-form">
      <div class="expense-form-row">
        <div class="expense-form-field expense-form-desc">
          <oj-c-input-text
            labelHint="Description"
            placeholder="e.g. Groceries"
            value={description}
            onvalueChanged={(event) => setDescription(event.detail.value ?? "")}
          />
        </div>
        <div class="expense-form-field expense-form-amount">
          <oj-c-input-number
            labelHint="Amount (₹)"
            min={0}
            step={1}
            value={amount}
            onvalueChanged={(event) => setAmount(event.detail.value ?? null)}
          />
        </div>
        <div class="expense-form-field expense-form-date">
          <oj-c-input-date-picker
            labelHint="Date"
            value={date}
            onvalueChanged={(event) => setDate(event.detail.value ?? todayIso())}
          />
        </div>
      </div>

      <div class="expense-form-field">
        <oj-c-radioset
          labelHint="Category"
          options={CATEGORY_OPTIONS}
          value={category}
          direction="row"
          onvalueChanged={(event) => setCategory(event.detail.value ?? "Other")}
        />
      </div>

      {category === "Other" && (
        <div class="expense-form-field">
          <oj-c-input-text
            labelHint="Custom category"
            placeholder="Enter a category name"
            value={customCategory}
            onvalueChanged={(event) =>
              setCustomCategory(event.detail.value ?? "")
            }
          />
        </div>
      )}

      <div class="expense-form-actions">
        <oj-c-button
          label="Add expense"
          chroming="solid"
          disabled={!canSubmit}
          onojAction={submit}
        />
      </div>
    </div>
  );
}