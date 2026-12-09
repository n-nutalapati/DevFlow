/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { useEffect, useMemo, useState } from "preact/hooks";
import { getStoredItem, setStoredItem } from "../fileStorage";
import {
  PRIORITY_ORDER,
  type FilterMode,
  type NewTodo,
  type Priority,
  type PriorityFilter,
  type SortMode,
  type Subtask,
  type ToastItem,
  type Todo,
  type TodoUpdate
} from "./types";

const STORAGE_KEY = "taskflow.todos.v1";

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function convertDescriptionToSubtasks(
  description: string,
  existingSubtasks: Subtask[] = []
): { description: string; subtasks: Subtask[] } {
  const lines = description.split(/\r?\n/);
  const markedItems = lines.map((line, index) => {
    const checkbox = line.match(
      /^\s*(?:(?:[-*+]|\d+[.)])\s+)?\[([ xX])\]\s*(.+?)\s*$/
    );
    if (checkbox) {
      return {
        index,
        text: checkbox[2].trim(),
        done: checkbox[1].toLowerCase() === "x"
      };
    }

    const bullet = line.match(/^\s*(?:[-*+]|\d+[.)])\s+(.+?)\s*$/);
    return bullet
      ? { index, text: bullet[1].trim(), done: false }
      : null;
  });
  const hasMarkedItems = markedItems.some((item) => item !== null);
  const items = hasMarkedItems
    ? markedItems.filter(
        (item): item is NonNullable<typeof item> => item !== null
      )
    : lines.flatMap((line, index) =>
        line.trim() ? [{ index, text: line.trim(), done: false }] : []
      );

  if (items.length === 0) return { description, subtasks: [] };

  const knownTexts = new Set(
    existingSubtasks.map((subtask) => subtask.text.trim().toLowerCase())
  );
  const subtasks = items.flatMap((item) => {
    const normalizedText = item.text.toLowerCase();
    if (!normalizedText || knownTexts.has(normalizedText)) return [];
    knownTexts.add(normalizedText);
    return [{ id: createId(), text: item.text, done: item.done }];
  });
  if (!hasMarkedItems) return { description: "", subtasks };

  const remainingDescription = lines
    .filter((_, index) => !items.some((item) => item.index === index))
    .join("\n")
    .replace(/^\s*\n+|\n+\s*$/g, "");
  return { description: remainingDescription, subtasks };
}

export function getLocalTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isOverdue(todo: Todo): boolean {
  if (todo.done || !todo.dueDate) return false;
  return todo.dueDate < getLocalTodayIso();
}

export function formatDueDate(dueDate: string | null): string {
  if (!dueDate) return "";
  const today = getLocalTodayIso();
  if (dueDate === today) return "Due today";
  const parts = dueDate.split("-");
  if (parts.length !== 3) return dueDate;
  const parsed = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );
  if (Number.isNaN(parsed.getTime())) return dueDate;
  return `Due ${parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  })}`;
}

function isValidPriority(value: unknown): value is Priority {
  return value === "high" || value === "medium" || value === "low";
}

function loadTodos(): Todo[] {
  try {
    const raw = getStoredItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Todo =>
          Boolean(item) &&
          typeof item.id === "string" &&
          typeof item.text === "string" &&
          typeof item.done === "boolean"
      )
      .map((item) => ({
        id: item.id,
        text: item.text,
        description:
          typeof item.description === "string" ? item.description : "",
        done: item.done,
        priority: isValidPriority(item.priority) ? item.priority : "medium",
        dueDate: typeof item.dueDate === "string" ? item.dueDate : null,
        linkedEntity:
          item.linkedEntity &&
          typeof item.linkedEntity.id === "string" &&
          typeof item.linkedEntity.label === "string"
            ? item.linkedEntity
            : null,
        createdAt:
          typeof item.createdAt === "string"
            ? item.createdAt
            : new Date().toISOString(),
        subtasks: Array.isArray(item.subtasks)
          ? item.subtasks.filter(
              (subtask): subtask is Todo["subtasks"][number] =>
                Boolean(subtask) &&
                typeof subtask.id === "string" &&
                typeof subtask.text === "string" &&
                typeof subtask.done === "boolean"
            )
          : []
      }));
  } catch {
    return [];
  }
}

export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>(loadTodos);
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      setStoredItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // Ignore storage write failures (e.g. private browsing / quota exceeded).
    }
  }, [todos]);

  const pushToast = (
    severity: ToastItem["severity"],
    summary: string,
    detail?: string
  ) => {
    const id = createId();
    setToasts((prev) => [
      ...prev.slice(-2),
      { id, severity, summary, detail, autoTimeout: 3000 }
    ]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const add = ({
    text,
    description,
    priority,
    dueDate,
    linkedEntity,
    subtasks = []
  }: NewTodo) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const item: Todo = {
      id: createId(),
      text: trimmed,
      description: description.trim(),
      done: false,
      priority,
      dueDate: dueDate || null,
      linkedEntity,
      createdAt: new Date().toISOString(),
      subtasks
    };
    setTodos((prev) => [item, ...prev]);
    pushToast("confirmation", "Task added", trimmed);
  };

  const toggle = (id: string) => {
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  };

  const addSubtask = (todoId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === todoId
          ? {
              ...todo,
              subtasks: [
                ...todo.subtasks,
                { id: createId(), text: trimmed, done: false }
              ]
            }
          : todo
      )
    );
  };

  const toggleSubtask = (todoId: string, subtaskId: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === todoId
          ? {
              ...todo,
              subtasks: todo.subtasks.map((subtask) =>
                subtask.id === subtaskId
                  ? { ...subtask, done: !subtask.done }
                  : subtask
              )
            }
          : todo
      )
    );
  };

  const removeSubtask = (todoId: string, subtaskId: string) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.id === todoId
          ? {
              ...todo,
              subtasks: todo.subtasks.filter(
                (subtask) => subtask.id !== subtaskId
              )
            }
          : todo
      )
    );
  };

  const update = (id: string, patch: TodoUpdate) => {
    const nextText = patch.text !== undefined ? patch.text.trim() : undefined;
    if (patch.text !== undefined && !nextText) return;
    setTodos((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              ...patch,
              text: nextText ?? t.text
            }
          : t
      )
    );
    pushToast("info", "Task updated");
  };

  const remove = (id: string) => {
    const target = todos.find((t) => t.id === id);
    setTodos((prev) => prev.filter((t) => t.id !== id));
    if (target) {
      pushToast("info", "Task deleted", target.text);
    }
  };

  const unlinkEntity = (
    type: string,
    entityId: string
  ) => {
    setTodos((prev) =>
      prev.map((todo) =>
        todo.linkedEntity?.type === type &&
        todo.linkedEntity.id === entityId
          ? { ...todo, linkedEntity: null }
          : todo
      )
    );
  };

  const clearCompleted = () => {
    const count = todos.filter((t) => t.done).length;
    if (count === 0) return;
    setTodos((prev) => prev.filter((t) => !t.done));
    pushToast(
      "info",
      `Cleared ${count} completed ${count === 1 ? "task" : "tasks"}`
    );
  };

  const toggleAll = () => {
    if (todos.length === 0) return;
    const allDone = todos.every((t) => t.done);
    setTodos((prev) => prev.map((t) => ({ ...t, done: !allDone })));
    pushToast(
      "info",
      allDone ? "All tasks marked active" : "All tasks marked completed"
    );
  };

  const stats = useMemo(() => {
    const total = todos.length;
    const completed = todos.filter((t) => t.done).length;
    const remaining = total - completed;
    const highPriorityRemaining = todos.filter(
      (t) => !t.done && t.priority === "high"
    ).length;
    const overdue = todos.filter(isOverdue).length;
    const completionPercent =
      total === 0 ? 0 : Math.round((completed / total) * 100);
    return {
      total,
      completed,
      remaining,
      highPriorityRemaining,
      overdue,
      completionPercent
    };
  }, [todos]);

  const filteredTodos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const filtered = todos.filter((todo) => {
      if (filterMode === "active" && todo.done) return false;
      if (filterMode === "completed" && !todo.done) return false;
      if (priorityFilter !== "all" && todo.priority !== priorityFilter) {
        return false;
      }
      if (
        query &&
        !todo.text.toLowerCase().includes(query) &&
        !todo.description.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (sortMode === "priority") {
        const diff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        if (diff !== 0) return diff;
      }
      if (sortMode === "dueDate") {
        if (a.dueDate && b.dueDate) {
          const diff = a.dueDate.localeCompare(b.dueDate);
          if (diff !== 0) return diff;
        } else if (a.dueDate !== b.dueDate) {
          return a.dueDate ? -1 : 1;
        }
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [todos, filterMode, priorityFilter, sortMode, searchQuery]);

  return {
    todos,
    filteredTodos,
    stats,
    filterMode,
    setFilterMode,
    priorityFilter,
    setPriorityFilter,
    sortMode,
    setSortMode,
    searchQuery,
    setSearchQuery,
    toasts,
    dismissToast,
    notify: pushToast,
    add,
    toggle,
    addSubtask,
    toggleSubtask,
    removeSubtask,
    update,
    remove,
    unlinkEntity,
    clearCompleted,
    toggleAll
  };
}
