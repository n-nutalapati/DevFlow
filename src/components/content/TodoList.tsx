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
}>;

export function TodoList({
  todos,
  hasAnyTodos,
  onToggle,
  onEdit,
  onRemove
}: Props) {
  const dataProvider = useMemo(
    () =>
      new ArrayDataProvider<string, Todo>(todos, {
        keyAttributes: "id"
      }),
    [todos]
  );

  const renderItem = (
    context: CListViewElement.ItemTemplateContext<string, Todo>
  ) => (
    <TodoItem
      todo={context.data}
      onToggle={onToggle}
      onEdit={onEdit}
      onRemove={onRemove}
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
    <section
      class="oj-panel taskflow-card taskflow-list-panel"
      aria-label="Task list"
    >
      <oj-c-list-view
        aria-label="Tasks"
        data={dataProvider}
        selectionMode="none"
        gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
      >
        <template slot="itemTemplate" render={renderItem} />
        <template slot="noData" render={renderNoData} />
      </oj-c-list-view>
    </section>
  );
}
