/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import ArrayDataProvider = require("ojs/ojarraydataprovider");
import { ImmutableKeySet, KeySetImpl } from "ojs/ojkeyset";
import "oj-c/badge";
import "oj-c/button";
import "oj-c/collapsible";
import "oj-c/dialog";
import "oj-c/form-layout";
import "oj-c/input-text";
import "oj-c/list-item-layout";
import "oj-c/list-view";
import "oj-c/select-single";
import "oj-c/text-area";
import type { CListViewElement } from "oj-c/list-view";
import { createStudioId } from "./storage";
import {
  NO_PROJECT_KEY,
  SCRIPT_FORMAT_DP,
  createProjectSelectDP,
  type StudioOption
} from "./studioOptions";
import {
  SCRIPT_TEMPLATE_DP,
  SCRIPT_TEMPLATES
} from "./templates";
import type {
  DialogueLine,
  ExportScope,
  Project,
  Script,
  ScriptFormat,
  ScriptScene
} from "./types";
import { createEmptyDialogue, createEmptyScene } from "./useStudio";

type Props = Readonly<{
  scripts: Script[];
  projects: Project[];
  activeScriptId: string | null;
  onSelectScript: (id: string | null) => void;
  onAddScript: (
    payload: Omit<Script, "id" | "createdAt" | "updatedAt">
  ) => Script;
  onUpdateScript: (
    id: string,
    patch: Partial<Omit<Script, "id" | "createdAt">>
  ) => void;
  onRemoveScript: (id: string) => void;
  onExport: (scope: ExportScope) => void;
}>;

export function ScriptsView({
  scripts,
  projects,
  activeScriptId,
  onSelectScript,
  onAddScript,
  onUpdateScript,
  onRemoveScript,
  onExport
}: Props) {
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newFormat, setNewFormat] = useState<ScriptFormat>("YouTube Video");
  const [newSummary, setNewSummary] = useState("");
  const [newCharactersRaw, setNewCharactersRaw] = useState("Host, Guest");
  const [newProjectKey, setNewProjectKey] = useState(NO_PROJECT_KEY);
  const [newTemplateKey, setNewTemplateKey] = useState("blank");

  const [speakerInput, setSpeakerInput] = useState("");

  useEffect(() => {
    if (!activeScriptId && scripts.length > 0) {
      onSelectScript(scripts[0].id);
    } else if (
      activeScriptId &&
      !scripts.some((s) => s.id === activeScriptId)
    ) {
      onSelectScript(scripts[0]?.id ?? null);
    }
  }, [activeScriptId, scripts, onSelectScript]);

  const activeScript = useMemo(
    () => scripts.find((s) => s.id === activeScriptId) ?? null,
    [scripts, activeScriptId]
  );

  const scriptsDP = useMemo(
    () =>
      new ArrayDataProvider<string, Script>(scripts, {
        keyAttributes: "id"
      }),
    [scripts]
  );

  const selectedKeySet = useMemo<ImmutableKeySet<string>>(
    () => new KeySetImpl(activeScriptId ? [activeScriptId] : []),
    [activeScriptId]
  );

  const projectSelectDP = useMemo(
    () => createProjectSelectDP(projects),
    [projects]
  );

  const characterDP = useMemo(() => {
    const names = activeScript?.characters.length
      ? activeScript.characters
      : ["Speaker 1"];
    const options: StudioOption[] = names.map((c) => ({ value: c, label: c }));
    return new ArrayDataProvider<string, StudioOption>(options, {
      keyAttributes: "value"
    });
  }, [activeScript?.characters]);

  const handleCreateScript = () => {
    if (!newTitle.trim()) return;
    const template =
      SCRIPT_TEMPLATES.find((item) => item.value === newTemplateKey) ??
      SCRIPT_TEMPLATES[0];
    const chars = newCharactersRaw
      .split(",")
      .map((c) => c.trim())
      .filter(Boolean);
    const characters = chars.length > 0 ? chars : ["Host", "Guest"];
    const created = onAddScript({
      title: newTitle.trim(),
      format: newFormat,
      summary: newSummary.trim(),
      characters,
      scenes: [
        {
          id: createStudioId("scene"),
          title: template.sceneTitle,
          location: template.location,
          scenario: template.scenario,
          dialogues: [createEmptyDialogue(characters[0])]
        }
      ],
      linkedProjectId: newProjectKey === NO_PROJECT_KEY ? null : newProjectKey
    });
    onSelectScript(created.id);
    setNewTitle("");
    setNewSummary("");
    setNewCharactersRaw("Host, Guest");
    setNewProjectKey(NO_PROJECT_KEY);
    setNewTemplateKey("blank");
    setNewDialogOpen(false);
  };

  const addCharacter = () => {
    if (!activeScript) return;
    const name = speakerInput.trim();
    if (!name || activeScript.characters.includes(name)) return;
    onUpdateScript(activeScript.id, {
      characters: [...activeScript.characters, name]
    });
    setSpeakerInput("");
  };

  const removeCharacter = (name: string) => {
    if (!activeScript || activeScript.characters.length <= 1) return;
    onUpdateScript(activeScript.id, {
      characters: activeScript.characters.filter((c) => c !== name)
    });
  };

  const updateScenes = (nextScenes: ScriptScene[]) => {
    if (!activeScript) return;
    onUpdateScript(activeScript.id, { scenes: nextScenes });
  };

  const addScene = () => {
    if (!activeScript) return;
    const nextScene = createEmptyScene(activeScript.scenes.length + 1);
    nextScene.dialogues = [
      createEmptyDialogue(activeScript.characters[0] ?? "Speaker 1")
    ];
    updateScenes([...activeScript.scenes, nextScene]);
  };

  const updateScene = (sceneId: string, patch: Partial<ScriptScene>) => {
    if (!activeScript) return;
    updateScenes(
      activeScript.scenes.map((sc) =>
        sc.id === sceneId ? { ...sc, ...patch } : sc
      )
    );
  };

  const moveScene = (index: number, delta: -1 | 1) => {
    if (!activeScript) return;
    const target = index + delta;
    if (target < 0 || target >= activeScript.scenes.length) return;
    const copy = [...activeScript.scenes];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    updateScenes(copy);
  };

  const removeScene = (sceneId: string) => {
    if (!activeScript) return;
    updateScenes(activeScript.scenes.filter((sc) => sc.id !== sceneId));
  };

  const addDialogue = (sceneId: string) => {
    if (!activeScript) return;
    const scene = activeScript.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    const chars = activeScript.characters;
    const lastSpeaker =
      scene.dialogues[scene.dialogues.length - 1]?.speaker ?? chars[0];
    const nextSpeaker =
      chars.length > 1
        ? chars[(chars.indexOf(lastSpeaker) + 1) % chars.length]
        : chars[0] ?? "Speaker";
    updateScene(sceneId, {
      dialogues: [...scene.dialogues, createEmptyDialogue(nextSpeaker)]
    });
  };

  const updateDialogue = (
    sceneId: string,
    dialogueId: string,
    patch: Partial<DialogueLine>
  ) => {
    if (!activeScript) return;
    const scene = activeScript.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    updateScene(sceneId, {
      dialogues: scene.dialogues.map((d) =>
        d.id === dialogueId ? { ...d, ...patch } : d
      )
    });
  };

  const removeDialogue = (sceneId: string, dialogueId: string) => {
    if (!activeScript) return;
    const scene = activeScript.scenes.find((s) => s.id === sceneId);
    if (!scene) return;
    updateScene(sceneId, {
      dialogues: scene.dialogues.filter((d) => d.id !== dialogueId)
    });
  };

  return (
    <div class="creator-scripts-layout">
      <aside class="oj-panel taskflow-card creator-scripts-sidebar">
        <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
          <h2 class="oj-typography-heading-xs taskflow-section-title">
            Scripts ({scripts.length})
          </h2>
          <oj-c-button
            label="New Script"
            chroming="callToAction"
            size="sm"
            onojAction={() => setNewDialogOpen(true)}
          />
        </div>

        <oj-c-list-view
          aria-label="Scripts list"
          data={scriptsDP}
          selectionMode="single"
          selected={selectedKeySet}
          gridlines={{ item: "visible", top: "hidden", bottom: "hidden" }}
          onselectedChanged={(event) => {
            const keys = (
              event.detail.value as unknown as {
                values?: () => Iterable<string>;
              }
            )?.values?.();
            if (keys) {
              const first = Array.from(keys)[0] ?? null;
              if (first) onSelectScript(first);
            }
          }}
        >
          <template
            slot="itemTemplate"
            render={(
              ctx: CListViewElement.ItemTemplateContext<string, Script>
            ) => (
              <oj-c-list-item-layout>
                <span class="oj-typography-body-md oj-text-color-primary">
                  {ctx.data.title}
                </span>
                <span
                  slot="secondary"
                  class="oj-typography-body-xs oj-text-color-secondary"
                >
                  {`${ctx.data.format} • ${ctx.data.scenes.length} ${
                    ctx.data.scenes.length === 1 ? "scene" : "scenes"
                  }`}
                </span>
              </oj-c-list-item-layout>
            )}
          />
          <template
            slot="noData"
            render={() => (
              <div class="taskflow-empty">
                <p class="oj-typography-body-sm oj-text-color-secondary">
                  No scripts yet. Click "New Script" to start writing.
                </p>
              </div>
            )}
          />
        </oj-c-list-view>
      </aside>

      <section class="creator-stack creator-scripts-editor">
        {!activeScript ? (
          <div class="oj-panel taskflow-card taskflow-empty">
            <p class="oj-typography-body-md oj-text-color-secondary">
              Select a script on the left or create a new script to write
              scenes, scenarios, and multi-speaker dialogues.
            </p>
          </div>
        ) : (
          <div class="creator-stack">
            <div class="oj-panel taskflow-card">
              <div class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-section-header">
                <h2 class="oj-typography-heading-sm taskflow-section-title">
                  Script Editor
                </h2>
                <div class="oj-flex creator-dialog-actions">
                  <oj-c-button
                    label="Export (.txt / .doc)"
                    chroming="outlined"
                    size="sm"
                    onojAction={() =>
                      onExport({ kind: "script", scriptId: activeScript.id })
                    }
                  />
                  <oj-c-button
                    label="Delete Script"
                    chroming="borderless"
                    size="sm"
                    onojAction={() => onRemoveScript(activeScript.id)}
                  />
                </div>
              </div>

              <div class="creator-form-grid">
                <div class="creator-span-2">
                  <oj-c-input-text
                    labelHint="Script title"
                    labelEdge="top"
                    userAssistanceDensity="compact"
                    value={activeScript.title}
                    onrawValueChanged={(e) =>
                      onUpdateScript(activeScript.id, {
                        title: e.detail.value ?? ""
                      })
                    }
                    onvalueChanged={(e) =>
                      onUpdateScript(activeScript.id, {
                        title: e.detail.value ?? ""
                      })
                    }
                  />
                </div>
                <oj-c-select-single
                  labelHint="Format"
                  labelEdge="top"
                  userAssistanceDensity="compact"
                  data={SCRIPT_FORMAT_DP}
                  itemText={(ctx) =>
                    (ctx.data as StudioOption<ScriptFormat>).label
                  }
                  value={activeScript.format}
                  onvalueChanged={(e) =>
                    onUpdateScript(activeScript.id, {
                      format:
                        (e.detail.value as ScriptFormat) ?? "YouTube Video"
                    })
                  }
                />
                <oj-c-select-single
                  labelHint="Linked project"
                  labelEdge="top"
                  userAssistanceDensity="compact"
                  data={projectSelectDP}
                  itemText={(ctx) => (ctx.data as StudioOption).label}
                  value={activeScript.linkedProjectId ?? NO_PROJECT_KEY}
                  onvalueChanged={(e) => {
                    const val = e.detail.value as string | undefined;
                    onUpdateScript(activeScript.id, {
                      linkedProjectId:
                        !val || val === NO_PROJECT_KEY ? null : val
                    });
                  }}
                />
                <div class="creator-span-full">
                  <oj-c-text-area
                    labelHint="Logline / Scenario summary"
                    labelEdge="top"
                    userAssistanceDensity="compact"
                    rows={2}
                    placeholder="Overall premise and goal for this script..."
                    value={activeScript.summary}
                    onrawValueChanged={(e) =>
                      onUpdateScript(activeScript.id, {
                        summary: e.detail.value ?? ""
                      })
                    }
                    onvalueChanged={(e) =>
                      onUpdateScript(activeScript.id, {
                        summary: e.detail.value ?? ""
                      })
                    }
                  />
                </div>
              </div>

              <div class="creator-cast-bar">
                <div class="creator-cast-add">
                  <oj-c-input-text
                    labelHint="Add character / speaker"
                    labelEdge="top"
                    userAssistanceDensity="compact"
                    placeholder="e.g. Co-Host, Interviewer, Narrator"
                    value={speakerInput}
                    onrawValueChanged={(e) =>
                      setSpeakerInput(e.detail.value ?? "")
                    }
                    onvalueChanged={(e) =>
                      setSpeakerInput(e.detail.value ?? "")
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") addCharacter();
                    }}
                  />
                  <oj-c-button
                    label="Add Speaker"
                    chroming="outlined"
                    size="sm"
                    disabled={!speakerInput.trim()}
                    onojAction={addCharacter}
                  />
                </div>
                <div class="oj-flex oj-sm-align-items-center creator-cast-chips">
                  {activeScript.characters.map((charName) => (
                    <div key={charName} class="oj-flex oj-sm-align-items-center creator-cast-chip">
                      <oj-c-badge
                        label={charName}
                        variant="infoSubtle"
                        size="sm"
                      />
                      {activeScript.characters.length > 1 && (
                        <oj-c-button
                          label="×"
                          tooltip={`Remove ${charName}`}
                          chroming="borderless"
                          size="xs"
                          onojAction={() => removeCharacter(charName)}
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {activeScript.scenes.map((scene, idx) => (
              <div key={scene.id} class="oj-panel taskflow-card">
                <oj-c-collapsible expanded={true} variant="horizontal-rule">
                  <div
                    slot="header"
                    class="oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center creator-scene-header"
                  >
                    <span class="oj-typography-heading-xs">
                      {`Scene ${idx + 1}: ${scene.title || "Untitled Scene"}`}
                    </span>
                    <div class="oj-flex creator-item-badges">
                      {scene.location && (
                        <oj-c-badge
                          label={scene.location}
                          variant="neutralSubtle"
                          size="sm"
                        />
                      )}
                      <oj-c-badge
                        label={`${scene.dialogues.length} ${
                          scene.dialogues.length === 1 ? "line" : "lines"
                        }`}
                        variant="infoSubtle"
                        size="sm"
                      />
                    </div>
                  </div>

                  <div class="creator-scene-body">
                    <div class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions">
                      <oj-c-button
                        label="Move Up"
                        chroming="borderless"
                        size="sm"
                        disabled={idx === 0}
                        onojAction={() => moveScene(idx, -1)}
                      />
                      <oj-c-button
                        label="Move Down"
                        chroming="borderless"
                        size="sm"
                        disabled={idx === activeScript.scenes.length - 1}
                        onojAction={() => moveScene(idx, 1)}
                      />
                      <oj-c-button
                        label="Delete Scene"
                        chroming="borderless"
                        size="sm"
                        onojAction={() => removeScene(scene.id)}
                      />
                    </div>

                    <div class="creator-form-grid">
                      <oj-c-input-text
                        labelHint="Scene title"
                        labelEdge="top"
                        userAssistanceDensity="compact"
                        value={scene.title}
                        onrawValueChanged={(e) =>
                          updateScene(scene.id, {
                            title: e.detail.value ?? ""
                          })
                        }
                        onvalueChanged={(e) =>
                          updateScene(scene.id, {
                            title: e.detail.value ?? ""
                          })
                        }
                      />
                      <oj-c-input-text
                        labelHint="Location / Setting"
                        labelEdge="top"
                        userAssistanceDensity="compact"
                        placeholder="e.g. INT. OFFICE - NIGHT"
                        value={scene.location}
                        onrawValueChanged={(e) =>
                          updateScene(scene.id, {
                            location: e.detail.value ?? ""
                          })
                        }
                        onvalueChanged={(e) =>
                          updateScene(scene.id, {
                            location: e.detail.value ?? ""
                          })
                        }
                      />
                      <div class="creator-span-full">
                        <oj-c-text-area
                          labelHint="Scenario & visual action"
                          labelEdge="top"
                          userAssistanceDensity="compact"
                          rows={2}
                          placeholder="Describe the scenario, camera cues, or action happening in this scene..."
                          value={scene.scenario}
                          onrawValueChanged={(e) =>
                            updateScene(scene.id, {
                              scenario: e.detail.value ?? ""
                            })
                          }
                          onvalueChanged={(e) =>
                            updateScene(scene.id, {
                              scenario: e.detail.value ?? ""
                            })
                          }
                        />
                      </div>
                    </div>

                    <div class="creator-dialogues-list">
                      {scene.dialogues.map((dlg, lineIdx) => (
                        <div key={dlg.id} class="creator-dialogue-row">
                          <div class="creator-dialogue-speaker">
                            <oj-c-select-single
                              labelHint={`Speaker #${lineIdx + 1}`}
                              labelEdge="top"
                              userAssistanceDensity="compact"
                              data={characterDP}
                              itemText={(ctx) =>
                                (ctx.data as StudioOption).label
                              }
                              value={dlg.speaker}
                              onvalueChanged={(e) =>
                                updateDialogue(scene.id, dlg.id, {
                                  speaker:
                                    (e.detail.value as string) ??
                                    activeScript.characters[0] ??
                                    "Speaker"
                                })
                              }
                            />
                            <oj-c-input-text
                              labelHint="Delivery / Direction"
                              labelEdge="top"
                              userAssistanceDensity="compact"
                              placeholder="e.g. excited, VO"
                              value={dlg.direction}
                              onrawValueChanged={(e) =>
                                updateDialogue(scene.id, dlg.id, {
                                  direction: e.detail.value ?? ""
                                })
                              }
                              onvalueChanged={(e) =>
                                updateDialogue(scene.id, dlg.id, {
                                  direction: e.detail.value ?? ""
                                })
                              }
                            />
                          </div>
                          <div class="creator-dialogue-line">
                            <oj-c-text-area
                              labelHint="Dialogue"
                              labelEdge="top"
                              userAssistanceDensity="compact"
                              rows={2}
                              placeholder="Write spoken dialogue..."
                              value={dlg.line}
                              onrawValueChanged={(e) =>
                                updateDialogue(scene.id, dlg.id, {
                                  line: e.detail.value ?? ""
                                })
                              }
                              onvalueChanged={(e) =>
                                updateDialogue(scene.id, dlg.id, {
                                  line: e.detail.value ?? ""
                                })
                              }
                            />
                          </div>
                          <div class="creator-dialogue-remove">
                            <oj-c-button
                              label="Remove"
                              chroming="borderless"
                              size="sm"
                              onojAction={() =>
                                removeDialogue(scene.id, dlg.id)
                              }
                            />
                          </div>
                        </div>
                      ))}

                      <div>
                        <oj-c-button
                          label="+ Add Dialogue Line"
                          chroming="outlined"
                          size="sm"
                          onojAction={() => addDialogue(scene.id)}
                        />
                      </div>
                    </div>
                  </div>
                </oj-c-collapsible>
              </div>
            ))}

            <div class="oj-flex oj-sm-justify-content-flex-start">
              <oj-c-button
                label="+ Add Scene"
                chroming="callToAction"
                onojAction={addScene}
              />
            </div>
          </div>
        )}
      </section>

      <oj-c-dialog
        opened={newDialogOpen}
        dialogTitle="Create New Script"
        cancelBehavior="icon"
        modality="modal"
        width="500px"
        maxWidth="94vw"
        onojClose={() => setNewDialogOpen(false)}
      >
        <div slot="body">
          <oj-c-form-layout maxColumns={1} direction="column">
            <oj-c-input-text
              labelHint="Script title"
              labelEdge="top"
              required={true}
              placeholder="e.g. Episode 5 — Two-Host Debate"
              value={newTitle}
              onrawValueChanged={(e) => setNewTitle(e.detail.value ?? "")}
              onvalueChanged={(e) => setNewTitle(e.detail.value ?? "")}
            />
            <oj-c-select-single
              labelHint="Start from template"
              labelEdge="top"
              data={SCRIPT_TEMPLATE_DP}
              itemText={(ctx) => ctx.data.label}
              value={newTemplateKey}
              onvalueChanged={(e) => {
                const key = (e.detail.value as string) ?? "blank";
                const template =
                  SCRIPT_TEMPLATES.find((item) => item.value === key) ??
                  SCRIPT_TEMPLATES[0];
                setNewTemplateKey(key);
                setNewFormat(template.format);
                setNewSummary(template.summary);
                setNewCharactersRaw(template.characters);
              }}
            />
            <oj-c-select-single
              labelHint="Format"
              labelEdge="top"
              data={SCRIPT_FORMAT_DP}
              itemText={(ctx) =>
                (ctx.data as StudioOption<ScriptFormat>).label
              }
              value={newFormat}
              onvalueChanged={(e) =>
                setNewFormat(
                  (e.detail.value as ScriptFormat) ?? "YouTube Video"
                )
              }
            />
            <oj-c-input-text
              labelHint="Characters (comma separated)"
              labelEdge="top"
              value={newCharactersRaw}
              onrawValueChanged={(e) =>
                setNewCharactersRaw(e.detail.value ?? "")
              }
              onvalueChanged={(e) =>
                setNewCharactersRaw(e.detail.value ?? "")
              }
            />
            <oj-c-select-single
              labelHint="Link to project"
              labelEdge="top"
              data={projectSelectDP}
              itemText={(ctx) => (ctx.data as StudioOption).label}
              value={newProjectKey}
              onvalueChanged={(e) =>
                setNewProjectKey((e.detail.value as string) ?? NO_PROJECT_KEY)
              }
            />
            <oj-c-text-area
              labelHint="Summary / Logline"
              labelEdge="top"
              rows={3}
              value={newSummary}
              onrawValueChanged={(e) => setNewSummary(e.detail.value ?? "")}
              onvalueChanged={(e) => setNewSummary(e.detail.value ?? "")}
            />
          </oj-c-form-layout>
        </div>
        <div
          slot="footer"
          class="oj-flex oj-sm-justify-content-flex-end creator-dialog-actions"
        >
          <oj-c-button
            label="Cancel"
            chroming="outlined"
            onojAction={() => setNewDialogOpen(false)}
          />
          <oj-c-button
            label="Create Script"
            chroming="callToAction"
            disabled={!newTitle.trim()}
            onojAction={handleCreateScript}
          />
        </div>
      </oj-c-dialog>
    </div>
  );
}
