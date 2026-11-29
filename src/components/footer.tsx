/**
 * @license
 * Copyright (c) 2014, 2026, Oracle and/or its affiliates.
 * Licensed under The Universal Permissive License (UPL), Version 1.0
 * as shown at https://oss.oracle.com/licenses/upl/
 * @ignore
 */
import { h } from "preact";

type Props = Readonly<{
  appName: string;
}>;

export function Footer({ appName }: Props) {
  return (
    <footer class="oj-web-applayout-footer" role="contentinfo">
      <div class="oj-web-applayout-max-width oj-flex oj-sm-justify-content-space-between oj-sm-align-items-center taskflow-footer-inner">
        <span class="oj-typography-body-xs oj-text-color-secondary">
          {appName} — Built with Oracle JET Core Pack
        </span>
        <span class="oj-typography-body-xs oj-text-color-secondary">
          Changes saved locally in your browser
        </span>
      </div>
    </footer>
  );
}
