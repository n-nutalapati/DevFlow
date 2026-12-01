/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { useEffect, useState } from "preact/hooks";
import {
  STORAGE_KEYS,
  createStudioId,
  isBookmarkGroup,
  loadJsonArray,
  saveJson
} from "./storage";
import type { BookmarkGroup, BookmarkLink } from "./types";

export function useBookmarks(
  onNotify: (
    severity: "confirmation" | "info" | "warning" | "error",
    summary: string,
    detail?: string
  ) => void
) {
  const [groups, setGroups] = useState<BookmarkGroup[]>(() =>
    loadJsonArray(STORAGE_KEYS.bookmarks, isBookmarkGroup)
  );

  useEffect(() => saveJson(STORAGE_KEYS.bookmarks, groups), [groups]);

  const addGroup = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setGroups((previous) => [
      ...previous,
      { id: createStudioId("bookmark-group"), name: trimmed, links: [] }
    ]);
    onNotify("confirmation", "Bookmark group created", trimmed);
  };

  const renameGroup = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setGroups((previous) =>
      previous.map((group) =>
        group.id === id ? { ...group, name: trimmed } : group
      )
    );
    onNotify("info", "Bookmark group renamed", trimmed);
  };

  const removeGroup = (id: string) => {
    const group = groups.find((item) => item.id === id);
    setGroups((previous) => previous.filter((item) => item.id !== id));
    if (group) onNotify("info", "Bookmark group deleted", group.name);
  };

  const addLink = (
    groupId: string,
    payload: Omit<BookmarkLink, "id">
  ) => {
    const title = payload.title.trim();
    if (!title || !payload.url) return;
    setGroups((previous) =>
      previous.map((group) =>
        group.id === groupId
          ? {
              ...group,
              links: [
                { id: createStudioId("bookmark"), title, url: payload.url },
                ...group.links
              ]
            }
          : group
      )
    );
    onNotify("confirmation", "Bookmark added", title);
  };

  const updateLink = (
    groupId: string,
    linkId: string,
    payload: Omit<BookmarkLink, "id">
  ) => {
    const title = payload.title.trim();
    if (!title || !payload.url) return;
    setGroups((previous) =>
      previous.map((group) =>
        group.id === groupId
          ? {
              ...group,
              links: group.links.map((link) =>
                link.id === linkId
                  ? { ...link, title, url: payload.url }
                  : link
              )
            }
          : group
      )
    );
    onNotify("info", "Bookmark updated", title);
  };

  const removeLink = (groupId: string, linkId: string) => {
    const link = groups
      .find((group) => group.id === groupId)
      ?.links.find((item) => item.id === linkId);
    setGroups((previous) =>
      previous.map((group) =>
        group.id === groupId
          ? {
              ...group,
              links: group.links.filter((item) => item.id !== linkId)
            }
          : group
      )
    );
    if (link) onNotify("info", "Bookmark deleted", link.title);
  };

  return {
    groups,
    addGroup,
    renameGroup,
    removeGroup,
    addLink,
    updateLink,
    removeLink
  };
}
