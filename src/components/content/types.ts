/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */

import type { LinkedEntity } from "../studio/types";

export type Priority = "high" | "medium" | "low";

export type FilterMode = "all" | "active" | "completed";

export type PriorityFilter = "all" | Priority;

export type SortMode = "newest" | "priority" | "dueDate";

export type Todo = {
  id: string;
  text: string;
  description: string;
  done: boolean;
  priority: Priority;
  dueDate: string | null;
  linkedEntity: LinkedEntity | null;
  createdAt: string;
  subtasks: Subtask[];
};

export type Subtask = {
  id: string;
  text: string;
  done: boolean;
};

export type TodoLinkOption = {
  value: string;
  label: string;
  linkedEntity: LinkedEntity | null;
};

export type NewTodo = {
  text: string;
  description: string;
  priority: Priority;
  dueDate: string | null;
  linkedEntity: LinkedEntity | null;
  subtasks?: Subtask[];
};

export type TodoUpdate = Partial<
  Pick<
    Todo,
    | "text"
    | "description"
    | "priority"
    | "dueDate"
    | "linkedEntity"
    | "subtasks"
  >
>;

export type ToastItem = {
  id: string;
  severity: "confirmation" | "info" | "warning" | "error";
  summary: string;
  detail?: string;
  autoTimeout: number;
};

export const PRIORITY_LABELS: Record<Priority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low"
};

export const PRIORITY_ORDER: Record<Priority, number> = {
  high: 0,
  medium: 1,
  low: 2
};
