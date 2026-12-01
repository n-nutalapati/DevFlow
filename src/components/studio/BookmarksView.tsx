/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useState } from "preact/hooks";
import "oj-c/button";
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-text";
import type { BookmarkGroup, BookmarkLink } from "./types";

type Props = Readonly<{
  groups: BookmarkGroup[];
  onAddGroup: (name: string) => void;
  onRenameGroup: (id: string, name: string) => void;
  onRemoveGroup: (id: string) => void;
  onAddLink: (groupId: string, link: Omit<BookmarkLink, "id">) => void;
  onUpdateLink: (
    groupId: string,
    linkId: string,
    link: Omit<BookmarkLink, "id">
  ) => void;
  onRemoveLink: (groupId: string, linkId: string) => void;
  onNotify: (
    severity: "confirmation" | "info" | "warning" | "error",
    summary: string,
    detail?: string
  ) => void;
}>;

type EditingLink = {
  groupId: string;
  link: BookmarkLink | null;
};

function normalizeUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.href;
  } catch {
    return null;
  }
}

export function BookmarksView({
  groups,
  onAddGroup,
  onRenameGroup,
  onRemoveGroup,
  onAddLink,
  onUpdateLink,
  onRemoveLink,
  onNotify
}: Props) {
  const [editingGroup, setEditingGroup] = useState<string | null>(null);
  const [groupName, setGroupName] = useState("");
  const [editingLink, setEditingLink] = useState<EditingLink | null>(null);
  const [linkTitle, setLinkTitle] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [urlError, setUrlError] = useState("");

  const openGroupDialog = (group?: BookmarkGroup) => {
    setEditingGroup(group?.id ?? "");
    setGroupName(group?.name ?? "");
  };

  const saveGroup = () => {
    const name = groupName.trim();
    if (!name) return;
    if (editingGroup) {
      onRenameGroup(editingGroup, name);
    } else {
      onAddGroup(name);
    }
    setEditingGroup(null);
    setGroupName("");
  };

  const openLinkDialog = (groupId: string, link?: BookmarkLink) => {
    setEditingLink({ groupId, link: link ?? null });
    setLinkTitle(link?.title ?? "");
    setLinkUrl(link?.url ?? "");
    setUrlError("");
  };

  const saveLink = () => {
    if (!editingLink || !linkTitle.trim()) return;
    const normalizedUrl = normalizeUrl(linkUrl);
    if (!normalizedUrl) {
      setUrlError("Enter a valid http or https URL.");
      return;
    }
    const payload = { title: linkTitle.trim(), url: normalizedUrl };
    if (editingLink.link) {
      onUpdateLink(editingLink.groupId, editingLink.link.id, payload);
    } else {
      onAddLink(editingLink.groupId, payload);
    }
    setEditingLink(null);
    setUrlError("");
  };

  const exportBookmarks = () => {
    try {
      const contents = JSON.stringify(
        { exportedAt: new Date().toISOString(), groups },
        null,
        2
      );
      const blob = new Blob([contents], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      try {
        link.href = url;
        link.download = `devflow-bookmarks-${new Date()
          .toISOString()
          .slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      onNotify("confirmation", "Bookmarks exported", "JSON file downloaded.");
    } catch (error) {
      const detail =
        error instanceof Error ? error.message : "The download could not be created.";
      onNotify("error", "Could not export bookmarks", detail);
    }
  };

  const bookmarkCount = groups.reduce(
    (count, group) => count + group.links.length,
    0
  );

  return (
    <div class="creator-stack">
      <section class="oj-panel taskflow-card">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <div>
            <h2 class="oj-typography-heading-sm taskflow-section-title">
              Bookmarks
            </h2>
            <p class="oj-typography-body-xs oj-text-color-secondary taskflow-summary-subtitle">
              Keep documentation, repositories, and other engineering resources organized by group.
            </p>
          </div>
          <div class="oj-flex creator-item-actions">
            <oj-c-button
              label="Export Bookmarks"
              chroming="outlined"
              disabled={bookmarkCount === 0}
              onojAction={exportBookmarks}
            />
            <oj-c-button
              label="New Group"
              chroming="callToAction"
              onojAction={() => openGroupDialog()}
            />
          </div>
        </div>
      </section>

      {groups.length === 0 ? (
        <section class="oj-panel taskflow-card taskflow-empty">
          <p class="oj-typography-body-sm oj-text-color-secondary">
            No bookmark groups yet. Create a group to organize useful URLs.
          </p>
        </section>
      ) : (
        <section class="devflow-bookmark-groups" aria-label="Bookmark groups">
          {groups.map((group) => (
            <article key={group.id} class="oj-panel taskflow-card">
              <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
                <div>
                  <h3 class="oj-typography-heading-xs taskflow-section-title">
                    {group.name}
                  </h3>
                  <span class="oj-typography-body-xs oj-text-color-secondary">
                    {group.links.length}{" "}
                    {group.links.length === 1 ? "bookmark" : "bookmarks"}
                  </span>
                </div>
                <div class="oj-flex creator-item-actions">
                  <oj-c-button
                    label="Add URL"
                    chroming="outlined"
                    size="sm"
                    onojAction={() => openLinkDialog(group.id)}
                  />
                  <oj-c-button
                    label="Rename"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => openGroupDialog(group)}
                  />
                  <oj-c-button
                    label="Delete Group"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => onRemoveGroup(group.id)}
                  />
                </div>
              </div>
              {group.links.length === 0 ? (
                <p class="oj-typography-body-sm oj-text-color-secondary">
                  No URLs in this group yet.
                </p>
              ) : (
                <ul class="devflow-bookmark-list">
                  {group.links.map((bookmark) => (
                    <li key={bookmark.id} class="devflow-bookmark-item">
                      <div class="devflow-bookmark-info">
                        <a
                          href={bookmark.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          class="oj-typography-body-md"
                        >
                          {bookmark.title}
                        </a>
                        <span class="oj-typography-body-xs oj-text-color-secondary devflow-bookmark-url">
                          {bookmark.url}
                        </span>
                      </div>
                      <div class="oj-flex creator-item-actions">
                        <oj-c-button
                          label="Edit"
                          chroming="borderless"
                          size="sm"
                          onojAction={() => openLinkDialog(group.id, bookmark)}
                        />
                        <oj-c-button
                          label="Delete"
                          chroming="borderless"
                          size="sm"
                          onojAction={() =>
                            onRemoveLink(group.id, bookmark.id)
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      )}

      <oj-c-dialog
        opened={editingGroup !== null}
        dialogTitle={editingGroup ? "Rename Group" : "Create Bookmark Group"}
        cancelBehavior="icon"
        modality="modal"
        width="440px"
        maxWidth="92vw"
        onojClose={() => setEditingGroup(null)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Group name"
              labelEdge="top"
              required={true}
              value={groupName}
              onrawValueChanged={(event) =>
                setGroupName(event.detail.value ?? "")
              }
              onvalueChanged={(event) =>
                setGroupName(event.detail.value ?? "")
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") saveGroup();
              }}
            />
          </oj-c-form-layout>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={() => setEditingGroup(null)}
          />
          <oj-c-button
            label={editingGroup ? "Save Group" : "Create Group"}
            chroming="callToAction"
            disabled={!groupName.trim()}
            onojAction={saveGroup}
          />
        </div>
      </oj-c-dialog>

      <oj-c-dialog
        opened={editingLink !== null}
        dialogTitle={editingLink?.link ? "Edit Bookmark" : "Add Bookmark"}
        cancelBehavior="icon"
        modality="modal"
        width="480px"
        maxWidth="92vw"
        onojClose={() => setEditingLink(null)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Title"
              labelEdge="top"
              required={true}
              value={linkTitle}
              onrawValueChanged={(event) =>
                setLinkTitle(event.detail.value ?? "")
              }
              onvalueChanged={(event) =>
                setLinkTitle(event.detail.value ?? "")
              }
            />
            <oj-c-input-text
              labelHint="URL"
              labelEdge="top"
              required={true}
              placeholder="https://docs.example.com"
              value={linkUrl}
              onrawValueChanged={(event) => {
                setLinkUrl(event.detail.value ?? "");
                setUrlError("");
              }}
              onvalueChanged={(event) => {
                setLinkUrl(event.detail.value ?? "");
                setUrlError("");
              }}
            />
            {urlError && (
              <span role="alert" class="oj-typography-body-xs oj-text-color-danger">
                {urlError}
              </span>
            )}
          </oj-c-form-layout>
        </div>
        <div slot="footer" class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={() => setEditingLink(null)}
          />
          <oj-c-button
            label={editingLink?.link ? "Save Bookmark" : "Add Bookmark"}
            chroming="callToAction"
            disabled={!linkTitle.trim() || !linkUrl.trim()}
            onojAction={saveLink}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
