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
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-date-picker";
import "oj-c/input-number";
import "oj-c/input-text";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import { getLocalTodayIso } from "../content/useTodos";
import {
  DescriptionEditor,
  renderFormattedDescription
} from "../content/DescriptionEditor";
import { createLinkedEntityOptions, linkedEntityFromKey, linkedEntityKey } from "./linkedOptions";
import type { LinkedEntityOption } from "./linkedOptions";
import type {
  ContentPlatform,
  CreatorNote,
  ExportScope,
  Idea,
  Project,
  PublicationRecord,
  ScheduleEvent,
  Script
} from "./types";

type Props = Readonly<{
  publications: PublicationRecord[];
  ideas: Idea[];
  scripts: Script[];
  projects: Project[];
  schedule: ScheduleEvent[];
  notes: CreatorNote[];
  onAdd: (payload: Omit<PublicationRecord, "id" | "createdAt">) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<PublicationRecord, "id" | "createdAt">>
  ) => void;
  onRemove: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

const PLATFORMS: ContentPlatform[] = [
  "YouTube",
  "Instagram",
  "TikTok",
  "Podcast",
  "Blog",
  "Other"
];
const PLATFORM_DP = new ArrayDataProvider<
  string,
  { value: string; label: string }
>(PLATFORMS.map((platform) => ({ value: platform, label: platform })), {
  keyAttributes: "value"
});

export function PerformanceView({
  publications,
  ideas,
  scripts,
  projects,
  schedule,
  notes,
  onAdd,
  onUpdate,
  onRemove,
  onExport
}: Props) {
  const [title, setTitle] = useState("");
  const [platform, setPlatform] = useState<ContentPlatform>("YouTube");
  const [publishedAt, setPublishedAt] = useState(getLocalTodayIso());
  const [views, setViews] = useState(0);
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState(0);
  const [shares, setShares] = useState(0);
  const [notesText, setNotesText] = useState("");
  const [linkedKey, setLinkedKey] = useState("none");
  const [editing, setEditing] = useState<PublicationRecord | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const linkOptions = useMemo(
    () => createLinkedEntityOptions({ ideas, scripts, projects, schedule, notes }),
    [ideas, scripts, projects, schedule, notes]
  );
  const linkDP = useMemo(
    () =>
      new ArrayDataProvider<string, LinkedEntityOption>(linkOptions, {
        keyAttributes: "value"
      }),
    [linkOptions]
  );
  const publicationsDP = useMemo(
    () =>
      new ArrayDataProvider<string, PublicationRecord>(publications, {
        keyAttributes: "id"
      }),
    [publications]
  );
  const totals = useMemo(
    () =>
      publications.reduce(
        (sum, item) => ({
          views: sum.views + item.views,
          likes: sum.likes + item.likes,
          comments: sum.comments + item.comments,
          shares: sum.shares + item.shares
        }),
        { views: 0, likes: 0, comments: 0, shares: 0 }
      ),
    [publications]
  );

  const resetForm = () => {
    setFormOpen(false);
    setEditing(null);
    setTitle("");
    setPlatform("YouTube");
    setPublishedAt(getLocalTodayIso());
    setViews(0);
    setLikes(0);
    setComments(0);
    setShares(0);
    setNotesText("");
    setLinkedKey("none");
  };
  const saveRecord = () => {
    if (!title.trim() || !publishedAt) return;
    const payload = {
      title: title.trim(),
      platform,
      publishedAt,
      views,
      likes,
      comments,
      shares,
      notes: notesText.trim(),
      linkedEntity: linkedEntityFromKey(linkedKey, linkOptions)
    };
    if (editing) onUpdate(editing.id, payload);
    else onAdd(payload);
    resetForm();
  };
  const editRecord = (record: PublicationRecord) => {
    setEditing(record);
    setTitle(record.title);
    setPlatform(record.platform);
    setPublishedAt(record.publishedAt);
    setViews(record.views);
    setLikes(record.likes);
    setComments(record.comments);
    setShares(record.shares);
    setNotesText(record.notes);
    setLinkedKey(linkedEntityKey(record.linkedEntity));
    setFormOpen(true);
  };
  const createRecord = () => {
    setEditing(null);
    setTitle("");
    setPlatform("YouTube");
    setPublishedAt(getLocalTodayIso());
    setViews(0);
    setLikes(0);
    setComments(0);
    setShares(0);
    setNotesText("");
    setLinkedKey("none");
    setFormOpen(true);
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">Post-publish Performance</h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Record results manually and learn which content resonates.
            </p>
          </div>
          <div class="oj-flex creator-dialog-actions">
            <oj-c-button
              label="Add Published Item"
              chroming="callToAction"
              size="sm"
              onojAction={createRecord}
            />
            <oj-c-button
              label="Export Performance"
              chroming="outlined"
              size="sm"
              disabled={publications.length === 0}
              onojAction={() => onExport({ kind: "performance" })}
            />
          </div>
        </div>
        <div class="creator-kpi-grid creator-performance-kpis">
          {[
            ["Published items", publications.length],
            ["Views", totals.views],
            ["Likes", totals.likes],
            ["Comments + shares", totals.comments + totals.shares]
          ].map(([label, value]) => (
            <div key={String(label)} class="oj-panel creator-kpi-card">
              <span class="oj-typography-body-xs oj-text-color-secondary">{label}</span>
              <strong class="oj-typography-heading-sm">{Number(value).toLocaleString()}</strong>
            </div>
          ))}
        </div>
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Published content performance"
          data={publicationsDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, PublicationRecord>
            ) => (
              <oj-c-list-item-layout>
                <span class="oj-typography-body-md oj-text-color-primary">
                  {ctx.data.title}
                </span>
                <span slot="secondary" class="oj-typography-body-xs oj-text-color-secondary">
                  {`${ctx.data.platform} | Published ${ctx.data.publishedAt} | ${ctx.data.views.toLocaleString()} views | ${ctx.data.likes.toLocaleString()} likes | ${ctx.data.comments.toLocaleString()} comments | ${ctx.data.shares.toLocaleString()} shares`}
                </span>
                <span slot="tertiary" class="oj-typography-body-xs oj-text-color-secondary">
                  {ctx.data.linkedEntity?.label}
                  {ctx.data.linkedEntity && ctx.data.notes && " | "}
                  {ctx.data.notes &&
                    renderFormattedDescription(ctx.data.notes)}
                </span>
                <oj-c-badge
                  slot="trailing"
                  label={ctx.data.platform}
                  variant="infoSubtle"
                  size="sm"
                />
                <div slot="action" class="oj-flex creator-item-actions">
                  <oj-c-button
                    label="Edit"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => editRecord(ctx.data)}
                  />
                  <oj-c-button
                    label="Delete"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => onRemove(ctx.data.id)}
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
                  No published results tracked yet.
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={formOpen}
        dialogTitle={editing ? "Edit Performance Record" : "Add Published Item"}
        cancelBehavior="icon"
        modality="modal"
        width="640px"
        maxWidth="94vw"
        onojClose={resetForm}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Content title"
              required={true}
              value={title}
              onrawValueChanged={(event) => setTitle(event.detail.value ?? "")}
              onvalueChanged={(event) => setTitle(event.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Platform"
              data={PLATFORM_DP}
              itemText={(ctx) => ctx.data.label}
              value={platform}
              onvalueChanged={(event) =>
                setPlatform((event.detail.value as ContentPlatform) ?? "YouTube")
              }
            />
            <oj-c-input-date-picker
              labelHint="Published date"
              value={publishedAt}
              onvalueChanged={(event) =>
                setPublishedAt(event.detail.value ?? getLocalTodayIso())
              }
            />
            <oj-c-select-single
              labelHint="Link to"
              data={linkDP}
              itemText={(ctx) => ctx.data.label}
              value={linkedKey}
              onvalueChanged={(event) =>
                setLinkedKey((event.detail.value as string) ?? "none")
              }
            />
            <oj-c-input-number
              labelHint="Views"
              min={0}
              step={1}
              value={views}
              onvalueChanged={(event) => setViews(Math.max(0, event.detail.value ?? 0))}
            />
            <oj-c-input-number
              labelHint="Likes"
              min={0}
              step={1}
              value={likes}
              onvalueChanged={(event) => setLikes(Math.max(0, event.detail.value ?? 0))}
            />
            <oj-c-input-number
              labelHint="Comments"
              min={0}
              step={1}
              value={comments}
              onvalueChanged={(event) => setComments(Math.max(0, event.detail.value ?? 0))}
            />
            <oj-c-input-number
              labelHint="Shares"
              min={0}
              step={1}
              value={shares}
              onvalueChanged={(event) => setShares(Math.max(0, event.detail.value ?? 0))}
            />
            <DescriptionEditor
              id="publication-notes"
              label="What worked / what to improve"
              rows={6}
              value={notesText}
              onChange={setNotesText}
            />
          </oj-c-form-layout>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={resetForm}
          />
          <oj-c-button
            label={editing ? "Save Metrics" : "Add Published Item"}
            chroming="callToAction"
            disabled={!title.trim() || !publishedAt}
            onojAction={saveRecord}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
