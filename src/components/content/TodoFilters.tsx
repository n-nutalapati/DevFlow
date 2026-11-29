/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo } from "preact/hooks";
import "oj-c/input-search";
import "oj-c/buttonset-single";
import "oj-c/select-single";
import "oj-c/button";
import { PRIORITY_FILTER_DATA, SORT_DATA, type SelectOption } from "./options";
import type { FilterMode, PriorityFilter, SortMode } from "./types";

type Props = Readonly<{
  total: number;
  remaining: number;
  completed: number;
  filterMode: FilterMode;
  onFilterModeChange: (mode: FilterMode) => void;
  priorityFilter: PriorityFilter;
  onPriorityFilterChange: (priority: PriorityFilter) => void;
  sortMode: SortMode;
  onSortModeChange: (sort: SortMode) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onToggleAll: () => void;
  onClearCompleted: () => void;
}>;

export function TodoFilters({
  total,
  remaining,
  completed,
  filterMode,
  onFilterModeChange,
  priorityFilter,
  onPriorityFilterChange,
  sortMode,
  onSortModeChange,
  searchQuery,
  onSearchQueryChange,
  onToggleAll,
  onClearCompleted
}: Props) {
  const statusItems = useMemo(
    () => [
      { value: "all", label: `All (${total})` },
      { value: "active", label: `Active (${remaining})` },
      { value: "completed", label: `Completed (${completed})` }
    ],
    [total, remaining, completed]
  );

  const allCompleted = total > 0 && remaining === 0;

  return (
    <section
      class="oj-panel taskflow-card taskflow-toolbar"
      aria-label="Filter and sort tasks"
    >
      <div class="oj-flex oj-sm-align-items-center oj-sm-justify-content-space-between taskflow-toolbar-row">
        <div class="taskflow-search">
          <oj-c-input-search
            aria-label="Search tasks"
            placeholder="Search tasks..."
            value={searchQuery}
            onrawValueChanged={(event) =>
              onSearchQueryChange(event.detail.value ?? "")
            }
            onvalueChanged={(event) =>
              onSearchQueryChange(event.detail.value ?? "")
            }
          />
        </div>

        <div class="taskflow-select-filter">
          <oj-c-select-single
            labelHint="Priority filter"
            labelEdge="none"
            userAssistanceDensity="compact"
            data={PRIORITY_FILTER_DATA}
            itemText={(ctx) =>
              (ctx.data as SelectOption<PriorityFilter>).label
            }
            value={priorityFilter}
            onvalueChanged={(event) =>
              onPriorityFilterChange(
                (event.detail.value as PriorityFilter) ?? "all"
              )
            }
          />
        </div>

        <div class="taskflow-select-sort">
          <oj-c-select-single
            labelHint="Sort by"
            labelEdge="none"
            userAssistanceDensity="compact"
            data={SORT_DATA}
            itemText={(ctx) => (ctx.data as SelectOption<SortMode>).label}
            value={sortMode}
            onvalueChanged={(event) =>
              onSortModeChange((event.detail.value as SortMode) ?? "newest")
            }
          />
        </div>
      </div>

      <div class="oj-flex oj-sm-align-items-center oj-sm-justify-content-space-between taskflow-toolbar-row taskflow-toolbar-actions">
        <oj-c-buttonset-single
          aria-label="Filter by completion status"
          chroming="outlined"
          size="sm"
          items={statusItems}
          value={filterMode}
          onvalueChanged={(event) => {
            if (event.detail.value) {
              onFilterModeChange(event.detail.value as FilterMode);
            }
          }}
        />

        <div class="oj-flex oj-sm-align-items-center taskflow-bulk-actions">
          <oj-c-button
            label={allCompleted ? "Mark all active" : "Complete all"}
            chroming="outlined"
            size="sm"
            disabled={total === 0}
            onojAction={onToggleAll}
          />
          <oj-c-button
            label="Clear completed"
            chroming="outlined"
            size="sm"
            disabled={completed === 0}
            onojAction={onClearCompleted}
          />
        </div>
      </div>
    </section>
  );
}
