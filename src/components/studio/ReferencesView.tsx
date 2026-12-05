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
import "oj-c/input-search";
import "oj-c/input-text";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import {
  DescriptionEditor,
  renderFormattedDescription
} from "../content/DescriptionEditor";
import { createLinkedEntityOptions, linkedEntityFromKey, linkedEntityKey } from "./linkedOptions";
import type { LinkedEntityOption } from "./linkedOptions";
import type {
  CreatorNote,
  CreatorReference,
  ExportScope,
  Idea,
  Project,
  ReferenceKind,
  ScheduleEvent,
  Script
} from "./types";

type Props = Readonly<{
  references: CreatorReference[];
  ideas: Idea[];
  scripts: Script[];
  projects: Project[];
  schedule: ScheduleEvent[];
  notes: CreatorNote[];
  onAdd: (payload: Omit<CreatorReference, "id" | "createdAt">) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<CreatorReference, "id" | "createdAt">>
  ) => void;
  onRemove: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

const REFERENCE_KINDS: ReferenceKind[] = [
  "Article",
  "Video",
  "Podcast",
  "Website",
  "Other"
];
const KIND_DP = new ArrayDataProvider<string, { value: string; label: string }>(
  REFERENCE_KINDS.map((kind) => ({ value: kind, label: kind })),
  { keyAttributes: "value" }
);

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export function ReferencesView({
  references,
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
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<ReferenceKind>("Article");
  const [details, setDetails] = useState("");
  const [linkedKey, setLinkedKey] = useState("none");
  const [editing, setEditing] = useState<CreatorReference | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [query, setQuery] = useState("");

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
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return references.filter(
      (reference) =>
        !search ||
        reference.title.toLowerCase().includes(search) ||
        reference.url.toLowerCase().includes(search) ||
        reference.notes.toLowerCase().includes(search)
    );
  }, [references, query]);
  const referencesDP = useMemo(
    () =>
      new ArrayDataProvider<string, CreatorReference>(filtered, {
        keyAttributes: "id"
      }),
    [filtered]
  );

  const resetForm = () => {
    setFormOpen(false);
    setEditing(null);
    setTitle("");
    setUrl("");
    setKind("Article");
    setDetails("");
    setLinkedKey("none");
  };
  const saveReference = () => {
    if (!title.trim() || !isHttpUrl(url.trim())) return;
    const payload = {
      title: title.trim(),
      url: url.trim(),
      kind,
      notes: details.trim(),
      linkedEntity: linkedEntityFromKey(linkedKey, linkOptions)
    };
    if (editing) onUpdate(editing.id, payload);
    else onAdd(payload);
    resetForm();
  };
  const editReference = (reference: CreatorReference) => {
    setEditing(reference);
    setTitle(reference.title);
    setUrl(reference.url);
    setKind(reference.kind);
    setDetails(reference.notes);
    setLinkedKey(linkedEntityKey(reference.linkedEntity));
    setFormOpen(true);
  };
  const createReference = () => {
    setEditing(null);
    setTitle("");
    setUrl("");
    setKind("Article");
    setDetails("");
    setLinkedKey("none");
    setFormOpen(true);
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">Reference Library</h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Save research, examples, and inspiration with the work they support.
            </p>
          </div>
          <oj-c-button
            label="Add Reference"
            chroming="callToAction"
            size="sm"
            onojAction={createReference}
          />
          <oj-c-button
            label="Export References"
            chroming="outlined"
            size="sm"
            disabled={references.length === 0}
            onojAction={() => onExport({ kind: "references" })}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <oj-c-input-search
          aria-label="Search references"
          placeholder="Search reference titles, URLs, or notes..."
          value={query}
          onrawValueChanged={(event) => setQuery(event.detail.value ?? "")}
          onvalueChanged={(event) => setQuery(event.detail.value ?? "")}
        />
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Saved references"
          data={referencesDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, CreatorReference>
            ) => (
              <oj-c-list-item-layout>
                <span class="oj-typography-body-md oj-text-color-primary">
                  {ctx.data.title}
                </span>
                <span slot="secondary" class="oj-typography-body-xs oj-text-color-secondary">
                  {ctx.data.url}
                </span>
                <span slot="tertiary" class="oj-typography-body-xs oj-text-color-secondary">
                  {ctx.data.linkedEntity?.label}
                  {ctx.data.linkedEntity && ctx.data.notes && " | "}
                  {ctx.data.notes &&
                    renderFormattedDescription(ctx.data.notes)}
                </span>
                <oj-c-badge
                  slot="trailing"
                  label={ctx.data.kind}
                  variant="infoSubtle"
                  size="sm"
                />
                <div slot="action" class="oj-flex creator-item-actions">
                  <oj-c-button
                    label="Open"
                    chroming="outlined"
                    size="sm"
                    onojAction={() => {
                      if (isHttpUrl(ctx.data.url)) {
                        window.open(ctx.data.url, "_blank", "noopener,noreferrer");
                      }
                    }}
                  />
                  <oj-c-button
                    label="Edit"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => editReference(ctx.data)}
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
                  No references found.
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={formOpen}
        dialogTitle={editing ? "Edit Reference" : "Add Reference"}
        cancelBehavior="icon"
        modality="modal"
        width="640px"
        maxWidth="94vw"
        onojClose={resetForm}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Reference title"
              labelEdge="top"
              required={true}
              value={title}
              onrawValueChanged={(event) => setTitle(event.detail.value ?? "")}
              onvalueChanged={(event) => setTitle(event.detail.value ?? "")}
            />
            <oj-c-input-text
              labelHint="URL (http or https)"
              labelEdge="top"
              required={true}
              value={url}
              onrawValueChanged={(event) => setUrl(event.detail.value ?? "")}
              onvalueChanged={(event) => setUrl(event.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Type"
              data={KIND_DP}
              itemText={(ctx) => ctx.data.label}
              value={kind}
              onvalueChanged={(event) =>
                setKind((event.detail.value as ReferenceKind) ?? "Article")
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
            <DescriptionEditor
              id="reference-notes"
              label="Notes"
              rows={6}
              value={details}
              onChange={setDetails}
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
            label={editing ? "Save Reference" : "Add Reference"}
            chroming="callToAction"
            disabled={!title.trim() || !isHttpUrl(url.trim())}
            onojAction={saveReference}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
