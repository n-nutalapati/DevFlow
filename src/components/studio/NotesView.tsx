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
import { createLinkedEntityOptions, linkedEntityFromKey, linkedEntityKey } from "./linkedOptions";
import type { LinkedEntityOption } from "./linkedOptions";
import type {
  CreatorNote,
  ExportScope,
  Idea,
  Project,
  ScheduleEvent,
  Script
} from "./types";

type Props = Readonly<{
  notes: CreatorNote[];
  ideas: Idea[];
  scripts: Script[];
  projects: Project[];
  schedule: ScheduleEvent[];
  onAdd: (payload: Omit<CreatorNote, "id" | "createdAt" | "updatedAt">) => void;
  onUpdate: (
    id: string,
    patch: Partial<Omit<CreatorNote, "id" | "createdAt">>
  ) => void;
  onRemove: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

export function NotesView({
  notes,
  ideas,
  scripts,
  projects,
  schedule,
  onAdd,
  onUpdate,
  onRemove,
  onExport
}: Props) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [linkedKey, setLinkedKey] = useState("none");
  const [editing, setEditing] = useState<CreatorNote | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [query, setQuery] = useState("");

  const linkOptions = useMemo(
    () => createLinkedEntityOptions({ ideas, scripts, projects, schedule }),
    [ideas, scripts, projects, schedule]
  );
  const linkDP = useMemo(
    () =>
      new ArrayDataProvider<string, LinkedEntityOption>(linkOptions, {
        keyAttributes: "value"
      }),
    [linkOptions]
  );
  const filteredNotes = useMemo(() => {
    const search = query.trim().toLowerCase();
    return [...notes]
      .filter(
        (note) =>
          !search ||
          note.title.toLowerCase().includes(search) ||
          note.content.toLowerCase().includes(search) ||
          note.tags.some((tag) => tag.toLowerCase().includes(search))
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [notes, query]);
  const notesDP = useMemo(
    () =>
      new ArrayDataProvider<string, CreatorNote>(filteredNotes, {
        keyAttributes: "id"
      }),
    [filteredNotes]
  );

  const resetForm = () => {
    setFormOpen(false);
    setEditing(null);
    setTitle("");
    setContent("");
    setTagsText("");
    setLinkedKey("none");
  };

  const saveNote = () => {
    if (!title.trim()) return;
    const payload = {
      title: title.trim(),
      content: content.trim(),
      tags: tagsText
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      linkedEntity: linkedEntityFromKey(linkedKey, linkOptions)
    };
    if (editing) {
      onUpdate(editing.id, payload);
    } else {
      onAdd(payload);
    }
    resetForm();
  };

  const editNote = (note: CreatorNote) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content);
    setTagsText(note.tags.join(", "));
    setLinkedKey(linkedEntityKey(note.linkedEntity));
    setFormOpen(true);
  };

  const createNote = () => {
    setEditing(null);
    setTitle("");
    setContent("");
    setTagsText("");
    setLinkedKey("none");
    setFormOpen(true);
  };

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">Notes</h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Keep research, meeting notes, and feedback linked to your work.
            </p>
          </div>
          <oj-c-button
            label="Create Note"
            chroming="callToAction"
            size="sm"
            onojAction={createNote}
          />
          <oj-c-button
            label="Export Notes"
            chroming="outlined"
            size="sm"
            disabled={notes.length === 0}
            onojAction={() => onExport({ kind: "notes" })}
          />
        </div>
      </section>

      <section class="oj-panel taskflow-card creator-toolbar">
        <oj-c-input-search
          aria-label="Search notes"
          placeholder="Search notes and tags..."
          value={query}
          onrawValueChanged={(event) => setQuery(event.detail.value ?? "")}
          onvalueChanged={(event) => setQuery(event.detail.value ?? "")}
        />
      </section>

      <section class="oj-panel taskflow-card taskflow-list-panel">
        <oj-c-list-view
          aria-label="Notes list"
          data={notesDP}
          selectionMode="none"
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, CreatorNote>
            ) => (
              <oj-c-list-item-layout>
                <span class="oj-typography-body-md oj-text-color-primary">
                  {ctx.data.title}
                </span>
                <span slot="secondary" class="oj-typography-body-sm oj-text-color-secondary creator-note-preview">
                  {ctx.data.content || "No note content"}
                </span>
                <span slot="tertiary" class="oj-typography-body-xs oj-text-color-secondary">
                  {[
                    ctx.data.linkedEntity?.label ?? "",
                    ctx.data.tags.length > 0
                      ? `Tags: ${ctx.data.tags.join(", ")}`
                      : ""
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </span>
                <div slot="action" class="oj-flex creator-item-actions">
                  <oj-c-button
                    label="Edit"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => editNote(ctx.data)}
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
                  {notes.length === 0
                    ? "No notes yet. Use Create Note to add research or production notes."
                    : "No notes match your search."}
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </section>

      <oj-c-dialog
        opened={formOpen}
        dialogTitle={editing ? "Edit Note" : "Create Note"}
        cancelBehavior="icon"
        modality="modal"
        width="520px"
        maxWidth="94vw"
        onojClose={resetForm}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Note title"
              labelEdge="top"
              required={true}
              value={title}
              onrawValueChanged={(event) => setTitle(event.detail.value ?? "")}
              onvalueChanged={(event) => setTitle(event.detail.value ?? "")}
            />
            <oj-c-input-text
              labelHint="Tags (comma separated)"
              labelEdge="top"
              value={tagsText}
              onrawValueChanged={(event) => setTagsText(event.detail.value ?? "")}
              onvalueChanged={(event) => setTagsText(event.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Link to"
              labelEdge="top"
              data={linkDP}
              itemText={(ctx) => ctx.data.label}
              value={linkedKey}
              onvalueChanged={(event) =>
                setLinkedKey((event.detail.value as string) ?? "none")
              }
            />
            <oj-c-text-area
              labelHint="Note"
              labelEdge="top"
              rows={5}
              placeholder="Write research, decisions, or feedback..."
              value={content}
              onrawValueChanged={(event) => setContent(event.detail.value ?? "")}
              onvalueChanged={(event) => setContent(event.detail.value ?? "")}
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
            label={editing ? "Save Note" : "Add Note"}
            chroming="callToAction"
            disabled={!title.trim()}
            onojAction={saveNote}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
