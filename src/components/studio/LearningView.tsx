/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import "oj-c/button";
import { saveJson, loadJsonArray, createStudioId, isLearningPlan, STORAGE_KEYS } from "./storage";
import type { LearningPlan, LearningStatus } from "./types";

type Props = Readonly<{
  onNotify: (
    severity: "confirmation" | "info" | "warning" | "error",
    summary: string,
    detail?: string
  ) => void;
}>;

const STATUS_LABELS: Record<LearningStatus, string> = {
  planned: "Planned",
  "in-progress": "In progress",
  completed: "Completed"
};

export function LearningView({ onNotify }: Props) {
  const [plans, setPlans] = useState<LearningPlan[]>(() =>
    loadJsonArray(STORAGE_KEYS.learnings, isLearningPlan)
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => saveJson(STORAGE_KEYS.learnings, plans), [plans]);

  const addPlan = () => {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;
    const now = new Date().toISOString();
    setPlans((previous) => [
      {
        id: createStudioId("learning"),
        title: trimmedTitle,
        description: description.trim(),
        status: "in-progress",
        progress: 0,
        notes: "",
        createdAt: now,
        updatedAt: now
      },
      ...previous
    ]);
    setTitle("");
    setDescription("");
    onNotify("confirmation", "Learning plan created", trimmedTitle);
  };

  const updatePlan = (
    id: string,
    patch: Partial<Pick<LearningPlan, "title" | "description" | "status" | "progress" | "notes">>
  ) => {
    setPlans((previous) =>
      previous.map((plan) =>
        plan.id === id
          ? {
              ...plan,
              ...patch,
              ...(patch.status === "completed" ? { progress: 100 } : {}),
              updatedAt: new Date().toISOString()
            }
          : plan
      )
    );
  };

  const removePlan = (plan: LearningPlan) => {
    setPlans((previous) => previous.filter((item) => item.id !== plan.id));
    onNotify("info", "Learning plan deleted", plan.title);
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <h2 class="oj-typography-heading-sm taskflow-section-title">
          Learning plans
        </h2>
        <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
          Plan what you want to learn, track progress, and keep notes with each
          learning goal.
        </p>
        <div class="creator-form-grid learning-create-form">
          <label>
            <span>Plan title</span>
            <input
              type="text"
              value={title}
              placeholder="e.g. Learn React testing"
              onInput={(event) => setTitle(event.currentTarget.value)}
            />
          </label>
          <label>
            <span>What do you want to learn?</span>
            <textarea
              rows={2}
              value={description}
              placeholder="Add a goal or brief outline"
              onInput={(event) => setDescription(event.currentTarget.value)}
            />
          </label>
          <div class="creator-span-full creator-form-actions">
            <oj-c-button
              label="Create learning plan"
              chroming="callToAction"
              disabled={!title.trim()}
              onojAction={addPlan}
            />
          </div>
        </div>
      </section>

      {plans.length === 0 ? (
        <section class="oj-panel taskflow-card taskflow-empty">
          <p class="oj-typography-body-md oj-text-color-secondary">
            No learning plans yet. Create one to start tracking your progress.
          </p>
        </section>
      ) : (
        <div class="learning-plan-list">
          {plans.map((plan) => (
            <article key={plan.id} class="oj-panel taskflow-card learning-plan">
              <div class="oj-flex oj-sm-justify-content-space-between learning-plan-heading">
                <label class="learning-plan-title">
                  <span class="oj-helper-hidden-accessible">Plan title</span>
                  <input
                    type="text"
                    value={plan.title}
                    onInput={(event) =>
                      updatePlan(plan.id, { title: event.currentTarget.value })
                    }
                  />
                </label>
                <oj-c-button
                  label="Delete plan"
                  chroming="borderless"
                  size="sm"
                  onojAction={() => removePlan(plan)}
                />
              </div>
              <label class="learning-plan-field">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={plan.description}
                  onInput={(event) =>
                    updatePlan(plan.id, {
                      description: event.currentTarget.value
                    })
                  }
                />
              </label>
              <div class="learning-plan-progress-row">
                <label>
                  <span>Status</span>
                  <select
                    value={plan.status}
                    onChange={(event) =>
                      updatePlan(plan.id, {
                        status: event.currentTarget.value as LearningStatus
                      })
                    }
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label class="learning-progress-control">
                  <span>Progress: {plan.progress}%</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={plan.progress}
                    onInput={(event) =>
                      updatePlan(plan.id, {
                        progress: Number(event.currentTarget.value)
                      })
                    }
                  />
                  <progress value={plan.progress} max="100">
                    {plan.progress}%
                  </progress>
                </label>
              </div>
              <label class="learning-plan-field">
                <span>Notes</span>
                <textarea
                  rows={4}
                  value={plan.notes}
                  placeholder="Capture key takeaways, useful links, or questions..."
                  onInput={(event) =>
                    updatePlan(plan.id, { notes: event.currentTarget.value })
                  }
                />
              </label>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
