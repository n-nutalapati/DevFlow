/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useState } from "preact/hooks";
import "oj-c/list-item-layout";
import "oj-c/checkbox";
import "oj-c/badge";
import "oj-c/button";
import { PRIORITY_LABELS, type Priority, type Todo } from "./types";
import { formatDueDate, isOverdue } from "./useTodos";
import { renderFormattedDescription } from "./DescriptionEditor";

type Props = Readonly<{
  todo: Todo;
  onToggle: (id: string) => void;
  onEdit: (todo: Todo) => void;
  onRemove: (id: string) => void;
  onAddSubtask: (todoId: string, text: string) => void;
  onToggleSubtask: (todoId: string, subtaskId: string) => void;
  onRemoveSubtask: (todoId: string, subtaskId: string) => void;
}>;

const PRIORITY_BADGE_VARIANT: Record<
  Priority,
  "dangerSubtle" | "warningSubtle" | "neutralSubtle"
> = {
  high: "dangerSubtle",
  medium: "warningSubtle",
  low: "neutralSubtle"
};

export function TodoItem({
  todo,
  onToggle,
  onEdit,
  onRemove,
  onAddSubtask,
  onToggleSubtask,
  onRemoveSubtask
}: Props) {
  const [subtaskText, setSubtaskText] = useState("");
  const [addingSubtask, setAddingSubtask] = useState(false);
  const overdue = isOverdue(todo);
  const dueText = formatDueDate(todo.dueDate);
  const completedSubtasks = todo.subtasks.filter((subtask) => subtask.done).length;

  const addSubtask = () => {
    if (!subtaskText.trim()) return;
    onAddSubtask(todo.id, subtaskText);
    setSubtaskText("");
    setAddingSubtask(false);
  };

  return (
    <oj-c-list-item-layout>
      <div slot="leading">
        <oj-c-checkbox
          value={todo.done}
          onvalueChanged={(event) => {
            const next = Boolean(event.detail.value);
            if (next !== todo.done) {
              onToggle(todo.id);
            }
          }}
        >
          <span class="oj-helper-hidden-accessible">
            {`Mark "${todo.text}" as ${todo.done ? "active" : "completed"}`}
          </span>
        </oj-c-checkbox>
      </div>

      <span
        class={
          todo.done
            ? "oj-typography-body-md taskflow-item-title is-done"
            : "oj-typography-body-md oj-text-color-primary taskflow-item-title"
        }
      >
        {todo.text}
      </span>

      {todo.description && (
        <span
          slot="secondary"
          class="oj-typography-body-sm oj-text-color-secondary taskflow-item-description"
        >
          {renderFormattedDescription(todo.description)}
        </span>
      )}

      <div class="taskflow-subtasks">
        {todo.subtasks.length > 0 && (
          <ul class="taskflow-subtask-list">
            {todo.subtasks.map((subtask) => (
              <li key={subtask.id} class="taskflow-subtask">
                <label>
                  <input
                    type="checkbox"
                    checked={subtask.done}
                    onChange={() => onToggleSubtask(todo.id, subtask.id)}
                  />
                  <span class={subtask.done ? "is-done" : ""}>
                    {subtask.text}
                  </span>
                </label>
                <button
                  type="button"
                  class="taskflow-subtask-remove"
                  aria-label={`Delete subtask ${subtask.text}`}
                  onClick={() => onRemoveSubtask(todo.id, subtask.id)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        {addingSubtask ? (
          <div class="taskflow-subtask-add">
            <input
              type="text"
              aria-label={`New subtask for ${todo.text}`}
              placeholder="Add a subtask"
              value={subtaskText}
              onInput={(event) => setSubtaskText(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addSubtask();
                }
              }}
            />
            <oj-c-button
              label="Add"
              chroming="borderless"
              size="sm"
              disabled={!subtaskText.trim()}
              onojAction={addSubtask}
            />
            <oj-c-button
              label="Cancel"
              chroming="borderless"
              size="sm"
              onojAction={() => {
                setAddingSubtask(false);
                setSubtaskText("");
              }}
            />
          </div>
        ) : (
          <oj-c-button
            label="Add subtask"
            chroming="borderless"
            size="sm"
            onojAction={() => setAddingSubtask(true)}
          />
        )}
      </div>

      {(dueText || overdue) && (
        <span
          slot="tertiary"
          class={
            overdue
              ? "oj-typography-body-xs oj-text-color-danger"
              : "oj-typography-body-xs oj-text-color-secondary"
          }
        >
          {overdue ? `${dueText} (Overdue)` : dueText}
        </span>
      )}

      <div
        slot="trailing"
        class="oj-flex oj-sm-align-items-center taskflow-item-badges"
      >
        {todo.done && (
          <oj-c-badge label="Done" variant="successSubtle" size="sm" />
        )}
        {todo.subtasks.length > 0 && (
          <oj-c-badge
            label={`${completedSubtasks}/${todo.subtasks.length} subtasks`}
            variant="infoSubtle"
            size="sm"
          />
        )}
          {todo.linkedEntity && (
            <oj-c-badge
              label={todo.linkedEntity.label}
              variant="infoSubtle"
              size="sm"
            />
          )}
        <oj-c-badge
          label={PRIORITY_LABELS[todo.priority]}
          variant={PRIORITY_BADGE_VARIANT[todo.priority]}
          size="sm"
        />
      </div>

      <div
        slot="action"
        class="oj-flex oj-sm-align-items-center taskflow-item-actions"
      >
        <oj-c-button
          label="Edit"
          chroming="borderless"
          size="sm"
          onojAction={() => onEdit(todo)}
        />
        <oj-c-button
          label="Delete"
          chroming="borderless"
          size="sm"
          onojAction={() => onRemove(todo.id)}
        />
      </div>
    </oj-c-list-item-layout>
  );
}
