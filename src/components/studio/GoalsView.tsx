/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import "oj-c/button";
import { parseAnnualGoalWorkbook } from "./annualGoalImport";
import {
  createStudioId,
  isAnnualGoal,
  loadJsonArray,
  saveJson,
  STORAGE_KEYS
} from "./storage";
import type { AnnualGoal } from "./types";

type Props = Readonly<{
  onNotify: (
    severity: "confirmation" | "info" | "warning" | "error",
    summary: string,
    detail?: string
  ) => void;
}>;

type ImportMessage = {
  role: "status" | "alert";
  text: string;
};

function getGoalStatus(progress: number): string {
  if (progress === 100) return "Achieved";
  return progress > 0 ? "In progress" : "Not started";
}

function goalKey(goal: Pick<AnnualGoal, "year" | "serialNumber">): string {
  return `${goal.year}:${goal.serialNumber.trim().toLocaleLowerCase()}`;
}

export function GoalsView({ onNotify }: Props) {
  const [goals, setGoals] = useState<AnnualGoal[]>(() =>
    loadJsonArray(STORAGE_KEYS.annualGoals, isAnnualGoal)
  );
  const [yearText, setYearText] = useState(String(new Date().getFullYear()));
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<ImportMessage | null>(
    null
  );
  const fileInput = useRef<HTMLInputElement>(null);
  const year = Number(yearText);
  const validYear = Number.isInteger(year) && year >= 1900 && year <= 2200;

  useEffect(() => saveJson(STORAGE_KEYS.annualGoals, goals), [goals]);

  const yearGoals = useMemo(
    () =>
      goals
        .filter((goal) => goal.year === year)
        .sort((a, b) =>
          a.serialNumber.localeCompare(b.serialNumber, undefined, {
            numeric: true,
            sensitivity: "base"
          })
        ),
    [goals, year]
  );

  const updateProgress = (goalId: string, progress: number) => {
    setGoals((previous) =>
      previous.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              progress: Math.max(0, Math.min(100, progress)),
              updatedAt: new Date().toISOString()
            }
          : goal
      )
    );
  };

  const importWorkbook = async (file: File, importYear: number) => {
    setImporting(true);
    setImportMessage(null);
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) {
        throw new Error("Please choose an .xlsx workbook.");
      }

      const result = await parseAnnualGoalWorkbook(await file.arrayBuffer());
      const now = new Date().toISOString();
      const existingByKey = new Map(
        goals
          .filter((goal) => goal.year === importYear)
          .map((goal) => [goalKey(goal), goal])
      );
      let addedCount = 0;
      let updatedCount = 0;
      const importedGoals = result.goals.map((row): AnnualGoal => {
        const key = `${importYear}:${row.serialNumber
          .trim()
          .toLocaleLowerCase()}`;
        const existing = existingByKey.get(key);
        if (existing) {
          updatedCount += 1;
          return {
            ...existing,
            title: row.title,
            indicators: row.indicators,
            updatedAt: now
          };
        }

        addedCount += 1;
        return {
          id: createStudioId("goal"),
          year: importYear,
          serialNumber: row.serialNumber,
          title: row.title,
          indicators: row.indicators,
          progress: 0,
          createdAt: now,
          updatedAt: now
        };
      });
      const importedByKey = new Map(
        importedGoals.map((goal) => [goalKey(goal), goal])
      );
      setGoals((previous) => {
        const existingKeys = new Set(previous.map(goalKey));
        const additions = importedGoals.filter(
          (goal) => !existingKeys.has(goalKey(goal))
        );
        return [
          ...additions,
          ...previous.map(
            (goal) => importedByKey.get(goalKey(goal)) ?? goal
          )
        ];
      });

      const issueSummary =
        result.issues.length > 0
          ? ` ${result.issues.length} row(s) were skipped: ${result.issues
              .slice(0, 3)
              .join(" ")}`
          : "";
      const message =
        `Imported ${result.goals.length} goal(s) for ${importYear}: ` +
        `${addedCount} new, ${updatedCount} updated.` +
        issueSummary;
      setImportMessage({ role: "status", text: message });
      onNotify("confirmation", "Annual goals imported", message);
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "The workbook could not be read.";
      setImportMessage({ role: "alert", text: detail });
      onNotify("error", "Could not import annual goals", detail);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <h2 class="oj-typography-heading-sm taskflow-section-title">
          Annual Goals
        </h2>
        <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
          Import your yearly goals and track progress against each one. Progress
          is manual; the achievement indicators remain reference points.
        </p>
        <div class="annual-goals-toolbar">
          <label>
            <span>Goal year</span>
            <input
              type="number"
              min="1900"
              max="2200"
              step="1"
              value={yearText}
              disabled={importing}
              onInput={(event) => {
                setYearText(event.currentTarget.value);
                setImportMessage(null);
              }}
            />
          </label>
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            aria-label="Choose annual goals workbook"
            hidden={true}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = "";
              if (file && validYear) void importWorkbook(file, year);
            }}
          />
          <oj-c-button
            label={importing ? "Importing..." : "Import goals from Excel"}
            chroming="callToAction"
            disabled={!validYear || importing}
            onojAction={() => fileInput.current?.click()}
          />
        </div>
        <p class="oj-typography-body-xs oj-text-color-secondary">
          The first worksheet should contain S#N, a goal-name column, and an
          achievement-indicators column. Re-importing updates goal details
          without resetting progress.
        </p>
        {!validYear && (
          <p class="oj-text-color-danger" role="alert">
            Enter a year between 1900 and 2200.
          </p>
        )}
        {importMessage && (
          <p role={importMessage.role} class="oj-typography-body-sm">
            {importMessage.text}
          </p>
        )}
      </section>

      {!validYear ? null : yearGoals.length === 0 ? (
        <section class="oj-panel taskflow-card taskflow-empty">
          <p class="oj-typography-body-md oj-text-color-secondary">
            No goals for {year} yet. Import your annual goals workbook to get
            started.
          </p>
        </section>
      ) : (
        <section class="annual-goal-list" aria-label={`${year} annual goals`}>
          {yearGoals.map((goal) => (
            <article key={goal.id} class="oj-panel taskflow-card annual-goal">
              <div class="annual-goal-heading">
                <span class="oj-typography-body-xs oj-text-color-secondary">
                  Goal {goal.serialNumber}
                </span>
                <span
                  class={`annual-goal-status ${
                    goal.progress === 100
                      ? "is-achieved"
                      : goal.progress > 0
                        ? "is-in-progress"
                        : ""
                  }`}
                >
                  {getGoalStatus(goal.progress)}
                </span>
              </div>
              <h3 class="oj-typography-heading-xs taskflow-section-title">
                {goal.title}
              </h3>
              <div class="annual-goal-indicators">
                <h4 class="oj-typography-body-sm">Achievement indicators</h4>
                {goal.indicators.length > 0 ? (
                  <ul>
                    {goal.indicators.map((indicator, index) => (
                      <li key={`${goal.id}-indicator-${index}`}>{indicator}</li>
                    ))}
                  </ul>
                ) : (
                  <p class="oj-typography-body-sm oj-text-color-secondary">
                    No indicators were provided for this goal.
                  </p>
                )}
              </div>
              <label class="annual-goal-progress">
                <span>Manual progress: {goal.progress}%</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={goal.progress}
                  disabled={importing}
                  aria-label={`Progress for goal ${goal.serialNumber}: ${goal.title}`}
                  onInput={(event) =>
                    updateProgress(
                      goal.id,
                      Number(event.currentTarget.value)
                    )
                  }
                />
                <progress value={goal.progress} max="100">
                  {goal.progress}%
                </progress>
              </label>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
