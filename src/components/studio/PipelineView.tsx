/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useMemo, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import "oj-c/badge";
import "oj-c/button";
import "oj-c/input-search";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import type { CListViewElement } from "oj-c/list-view";
import {
  IDEA_STATUSES,
  IDEA_STATUS_DP,
  type StudioOption
} from "./studioOptions";
import type { ExportScope, Idea, IdeaStatus } from "./types";

type Props = Readonly<{
  ideas: Idea[];
  onUpdate: (
    id: string,
    patch: Partial<Omit<Idea, "id" | "createdAt">>
  ) => void;
  onNavigateIdeas: () => void;
  onExport: (scope: ExportScope) => void;
}>;

export function PipelineView({
  ideas,
  onUpdate,
  onNavigateIdeas,
  onExport
}: Props) {
  const [query, setQuery] = useState("");
  const filteredIdeas = useMemo(() => {
    const search = query.trim().toLowerCase();
    return ideas.filter(
      (idea) =>
        idea.status !== "archived" &&
        (!search ||
          idea.title.toLowerCase().includes(search) ||
          idea.hook.toLowerCase().includes(search))
    );
  }, [ideas, query]);
  const ideaDP = useMemo(
    () =>
      new ArrayDataProvider<string, Idea>(filteredIdeas, {
        keyAttributes: "id"
      }),
    [filteredIdeas]
  );
  const stageCounts = useMemo(
    () =>
      IDEA_STATUSES.filter((stage) => stage.value !== "archived").map(
        (stage) => ({
          ...stage,
          count: ideas.filter((idea) => idea.status === stage.value).length
        })
      ),
    [ideas]
  );

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">Content Pipeline</h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Move ideas through research, writing, production, review, and publishing.
            </p>
          </div>
          <div class="oj-flex creator-item-actions">
            <oj-c-button
              label="Manage Ideas"
              chroming="outlined"
              size="sm"
              onojAction={onNavigateIdeas}
            />
            <oj-c-button
              label="Export Ideas"
              chroming="outlined"
              size="sm"
              disabled={ideas.length === 0}
              onojAction={() => onExport({ kind: "ideas" })}
            />
          </div>
        </div>
        <div class="creator-pipeline-stages" aria-label="Items by pipeline stage">
          {stageCounts.map((stage) => (
            <div key={stage.value} class="oj-panel creator-pipeline-stage">
              <span class="oj-typography-body-xs oj-text-color-secondary">
                {stage.label}
              </span>
              <strong class="oj-typography-heading-sm">{stage.count}</strong>
            </div>
          ))}
        </div>
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <oj-c-input-search
          aria-label="Search pipeline"
          placeholder="Search content in the pipeline..."
          value={query}
          onrawValueChanged={(event) => setQuery(event.detail.value ?? "")}
          onvalueChanged={(event) => setQuery(event.detail.value ?? "")}
        />
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Content pipeline items"
          data={ideaDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(ctx: CListViewElement.ItemTemplateContext<string, Idea>) => (
              <oj-c-list-item-layout>
                <span class="oj-typography-body-md oj-text-color-primary">
                  {ctx.data.title}
                </span>
                <span slot="secondary" class="oj-typography-body-xs oj-text-color-secondary">
                  {ctx.data.hook || ctx.data.category}
                </span>
                <div slot="trailing" class="creator-pipeline-status">
                  <oj-c-select-single
                    aria-label={`Stage for ${ctx.data.title}`}
                    data={IDEA_STATUS_DP}
                    itemText={(option) =>
                      (option.data as StudioOption<IdeaStatus>).label
                    }
                    value={ctx.data.status}
                    onvalueChanged={(event) => {
                      const status = event.detail.value as IdeaStatus | null;
                      if (status && status !== ctx.data.status) {
                        onUpdate(ctx.data.id, { status });
                      }
                    }}
                  />
                </div>
              </oj-c-list-item-layout>
            )}
          />
          <template
            slot="noData"
            render={() => (
              <div class="taskflow-empty">
                <p class="oj-typography-body-sm oj-text-color-secondary">
                  {ideas.length === 0
                    ? "Add an idea to start your content pipeline."
                    : "No active content items match your search."}
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>
    </div>
  );
}
