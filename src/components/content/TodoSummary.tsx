/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import "oj-c/badge";
import "oj-c/meter-bar";

type Props = Readonly<{
  total: number;
  remaining: number;
  completed: number;
  highPriorityRemaining: number;
  overdue: number;
  completionPercent: number;
}>;

export function TodoSummary({
  total,
  remaining,
  completed,
  highPriorityRemaining,
  overdue,
  completionPercent
}: Props) {
  return (
    <section
      class="oj-panel taskflow-card taskflow-summary"
      aria-label="Task summary"
    >
      <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center taskflow-summary-header">
        <div>
          <h2 class="oj-typography-heading-sm taskflow-section-title">
            My Tasks
          </h2>
          <p class="oj-typography-body-sm oj-text-color-secondary taskflow-summary-subtitle">
            {total === 0
              ? "No tasks yet — use Create Task to get started."
              : `${completed} of ${total} ${
                  total === 1 ? "task" : "tasks"
                } completed (${completionPercent}%)`}
          </p>
        </div>
        <div class="oj-flex oj-sm-align-items-center taskflow-badges">
          <oj-c-badge
            label={`${remaining} Active`}
            variant="infoSubtle"
            size="md"
          />
          <oj-c-badge
            label={`${completed} Done`}
            variant="successSubtle"
            size="md"
          />
          {highPriorityRemaining > 0 && (
            <oj-c-badge
              label={`${highPriorityRemaining} High`}
              variant="warningSubtle"
              size="md"
            />
          )}
          {overdue > 0 && (
            <oj-c-badge
              label={`${overdue} Overdue`}
              variant="dangerSubtle"
              size="md"
            />
          )}
        </div>
      </div>

      <div class="taskflow-progress">
        <oj-c-meter-bar
          aria-label="Task completion progress"
          min={0}
          max={100}
          value={completionPercent}
          readonly={true}
          size="sm"
          datatip={({ value }) => `${value}% completed`}
        />
      </div>
    </section>
  );
}
