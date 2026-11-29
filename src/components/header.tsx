/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";
import "oj-c/avatar";
import "oj-c/badge";

type Props = Readonly<{
  appName: string;
  appSubtitle: string;
}>;

export function Header({ appName, appSubtitle }: Props) {
  return (
    <header role="banner" class="oj-web-applayout-header taskflow-header">
      <div class="oj-web-applayout-max-width oj-flex-bar oj-sm-align-items-center">
        <div class="oj-flex-bar-start oj-flex oj-sm-align-items-center taskflow-brand">
          <oj-c-avatar
            initials="CF"
            background="teal"
            size="sm"
            aria-label={appName}
          />
          <div class="taskflow-brand-text">
            <h1 class="oj-web-applayout-header-title taskflow-header-title" title={appName}>
              {appName}
            </h1>
            <span class="oj-typography-body-xs oj-text-color-secondary taskflow-header-subtitle">
              {appSubtitle}
            </span>
          </div>
        </div>
        <div class="oj-flex-bar-end">
          <oj-c-badge label="Oracle JET" variant="infoSubtle" size="sm" />
        </div>
      </div>
    </header>
  );
}
