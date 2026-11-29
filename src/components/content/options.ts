/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import type { Priority, PriorityFilter, SortMode } from "./types";

export type SelectOption<V extends string> = {
  value: V;
  label: string;
};

const PRIORITY_OPTIONS: SelectOption<Priority>[] = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" }
];

const PRIORITY_FILTER_OPTIONS: SelectOption<PriorityFilter>[] = [
  { value: "all", label: "All priorities" },
  { value: "high", label: "High priority" },
  { value: "medium", label: "Medium priority" },
  { value: "low", label: "Low priority" }
];

const SORT_OPTIONS: SelectOption<SortMode>[] = [
  { value: "newest", label: "Newest first" },
  { value: "priority", label: "Priority" },
  { value: "dueDate", label: "Due date" }
];

export const PRIORITY_DATA = new ArrayDataProvider<
  Priority,
  SelectOption<Priority>
>(PRIORITY_OPTIONS, { keyAttributes: "value" });

export const PRIORITY_FILTER_DATA = new ArrayDataProvider<
  PriorityFilter,
  SelectOption<PriorityFilter>
>(PRIORITY_FILTER_OPTIONS, { keyAttributes: "value" });

export const SORT_DATA = new ArrayDataProvider<
  SortMode,
  SelectOption<SortMode>
>(SORT_OPTIONS, { keyAttributes: "value" });
