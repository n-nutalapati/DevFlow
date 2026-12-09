/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/list-view";
import type { CListViewElement } from "oj-c/list-view";
import type { Todo } from "./types";
import { TodoItem } from "./TodoItem";

type Props = Readonly<{
  todos: Todo[];
  hasAnyTodos: boolean;
  onToggle: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onRemove: (id: string) => void;
  onAddSubtask: (todoId: string, text: string) => void;
  onToggleSubtask: (todoId: string, subtaskId: string) => void;
  onRemoveSubtask: (todoId: string, subtaskId: string) => void;
}>;

type TodoWeekGroup = {
  key: string;
  label: string;
  todos: Todo[];
};

function getWeekGroup(todo: Todo): { key: string; label: string } {
  if (!todo.dueDate) return { key: "unscheduled", label: "No due date" };
  const [year, month, day] = todo.dueDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return { key: "unscheduled", label: "No due date" };
  }
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
  const format = (value: Date) =>
    value.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const endDate = new Date(date);
  endDate.setDate(endDate.getDate() + 6);
  return {
    key,
    label: `Week of ${format(date)} – ${format(endDate)}`
  };
}

export function TodoList({
  todos,
  hasAnyTodos,
  onToggle,
  onEdit,
  onRemove,
  onAddSubtask,
  onToggleSubtask,
  onRemoveSubtask
}: Props) {
  const groups = useMemo(() => {
    const grouped = new Map<string, TodoWeekGroup>();
    todos.forEach((todo) => {
      const { key, label } = getWeekGroup(todo);
      const group = grouped.get(key) ?? { key, label, todos: [] };
      group.todos.push(todo);
      grouped.set(key, group);
    });
    return [...grouped.values()].sort((a, b) => {
      if (a.key === "unscheduled") return 1;
      if (b.key === "unscheduled") return -1;
      return a.key.localeCompare(b.key);
    });
  }, [todos]);

  const renderItem = (
    context: CListViewElement.ItemTemplateContext<string, Todo>
  ) => (
    <TodoItem
      todo={context.data}
      onToggle={onToggle}
      onEdit={onEdit}
      onRemove={onRemove}
      onAddSubtask={onAddSubtask}
      onToggleSubtask={onToggleSubtask}
      onRemoveSubtask={onRemoveSubtask}
    />
  );

  const renderNoData = () => (
    <div class="taskflow-empty">
      <p class="oj-typography-body-md oj-text-color-secondary">
        {hasAnyTodos
          ? "No tasks match the current search or filters."
          : "You are all caught up! Use Create Task to get started."}
      </p>
    </div>
  );

  return (
    <div class="taskflow-week-groups" aria-label="Tasks grouped by due week">
      {groups.length === 0 ? (
        <section class="oj-panel taskflow-card taskflow-list-panel">
          {renderNoData()}
        </section>
      ) : (
        groups.map((group) => {
          const dataProvider = new ArrayDataProvider<string, Todo>(
            group.todos,
            { keyAttributes: "id" }
          );
          return (
            <section
              key={group.key}
              class="oj-panel taskflow-card taskflow-list-panel"
              aria-label={group.label}
            >
              <h3 class="oj-typography-heading-xs taskflow-section-title taskflow-week-heading">
                {group.label}
                <span class="oj-typography-body-xs oj-text-color-secondary">
                  {group.todos.length}
                </span>
              </h3>
              <oj-c-list-view
                aria-label={`${group.label} tasks`}
                data={dataProvider}
                selectionMode="none"
                gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
              >
                <template slot="itemTemplate" render={renderItem} />
              </oj-c-list-view>
            </section>
          );
        })
      )}
    </div>
  );
}
