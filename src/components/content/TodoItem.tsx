/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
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
}>;

const PRIORITY_BADGE_VARIANT: Record<
  Priority,
  "dangerSubtle" | "warningSubtle" | "neutralSubtle"
> = {
  high: "dangerSubtle",
  medium: "warningSubtle",
  low: "neutralSubtle"
};

export function TodoItem({ todo, onToggle, onEdit, onRemove }: Props) {
  const overdue = isOverdue(todo);
  const dueText = formatDueDate(todo.dueDate);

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
