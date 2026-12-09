/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { registerCustomElement } from "ojs/ojvcomponent";
import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import Context = require("ojs/ojcontext");
import "oj-c/button";
import { Footer } from "./footer";
import { Header } from "./header";
import { Content } from "./content/index";
import {
  chooseExistingDataFile,
  createDataFile,
  getFilePickerCapabilities,
  getFileStorageStatus,
  initializeFileStorage,
  reconnectSavedDataFile,
  subscribeToFileStorage,
  type FileStorageStatus
} from "./fileStorage";

type Props = Readonly<{
  appName?: string;
  appSubtitle?: string;
}>;

export const App = registerCustomElement(
  "app-root",
  ({
    appName = "DevFlow",
    appSubtitle = "Developer Workspace"
  }: Props) => {
    const [fileStatus, setFileStatus] = useState<FileStorageStatus>(
      getFileStorageStatus
    );

    useEffect(() => {
      Context.getPageContext().getBusyContext().applicationBootstrapComplete();
    }, []);

    useEffect(() => {
      const unsubscribe = subscribeToFileStorage(setFileStatus);
      void initializeFileStorage();
      return unsubscribe;
    }, []);

    const connected =
      fileStatus.phase === "unsupported" ||
      (Boolean(fileStatus.fileName) &&
        ["ready", "saving", "error"].includes(fileStatus.phase));
    const pickerCapabilities = getFilePickerCapabilities();
    const connectToFile = () => void reconnectSavedDataFile();
    const storageStatusLabel =
      fileStatus.phase === "unsupported"
        ? "File access is unavailable in this browser; data is stored in this browser instead."
        : fileStatus.phase === "saving"
          ? `Saving to ${fileStatus.fileName}...`
          : fileStatus.phase === "error"
            ? fileStatus.error ?? "Could not access the data file."
            : `Data file: ${fileStatus.fileName}`;

    return (
      <div id="appContainer" class="oj-web-applayout-page">
        <Header appName={appName} appSubtitle={appSubtitle} />
        {connected ? (
          <>
            <section
              class="oj-web-applayout-max-width oj-flex oj-sm-align-items-center file-storage-status"
              role="status"
            >
              <span>{storageStatusLabel}</span>
              {fileStatus.phase !== "unsupported" && (
                <div class="file-storage-actions">
                  {pickerCapabilities.open && (
                    <oj-c-button
                      label="Choose existing JSON file"
                      chroming="outlined"
                      size="sm"
                      onojAction={() => void chooseExistingDataFile()}
                      disabled={fileStatus.phase === "saving"}
                    />
                  )}
                  {pickerCapabilities.save && (
                    <oj-c-button
                      label="Create new JSON file"
                      chroming="outlined"
                      size="sm"
                      onojAction={() => void createDataFile()}
                      disabled={fileStatus.phase === "saving"}
                    />
                  )}
                </div>
              )}
            </section>
            <Content />
          </>
        ) : (
          <main class="oj-web-applayout-max-width file-storage-setup">
            <section class="taskflow-card">
              <h2 class="oj-typography-heading-sm">Choose your data file</h2>
              {fileStatus.phase === "checking" ? (
                <p>
                  {fileStatus.fileName
                    ? "Switching data files..."
                    : "Checking for a previously selected file..."}
                </p>
              ) : fileStatus.phase === "permission-needed" ? (
                <p>
                  Allow read and write access to {fileStatus.fileName}. If the
                  file is empty, existing browser data will be copied into it;
                  otherwise, its data will be loaded.
                </p>
              ) : (
                <p>
                  Select or create a JSON file for all app data. Existing data
                  in this browser will be copied into a new empty file and kept
                  in the browser as a backup. The file is not encrypted.
                </p>
              )}
              {fileStatus.error && (
                <p class="oj-text-color-danger" role="alert">
                  {fileStatus.error}
                </p>
              )}
              {fileStatus.phase === "permission-needed" ? (
                <oj-c-button
                  label="Allow file access"
                  chroming="callToAction"
                  onojAction={connectToFile}
                />
              ) : (
                <div class="file-storage-actions">
                  {fileStatus.phase !== "checking" &&
                    pickerCapabilities.open && (
                      <oj-c-button
                        label="Choose existing JSON file"
                        chroming="callToAction"
                        onojAction={() => void chooseExistingDataFile()}
                      />
                    )}
                  {fileStatus.phase !== "checking" &&
                    pickerCapabilities.save && (
                      <oj-c-button
                        label="Create new JSON file"
                        chroming={
                          pickerCapabilities.open ? "outlined" : "callToAction"
                        }
                        onojAction={() => void createDataFile()}
                      />
                    )}
                </div>
              )}
            </section>
          </main>
        )}
        <Footer appName={appName} />
      </div>
    );
  }
);
