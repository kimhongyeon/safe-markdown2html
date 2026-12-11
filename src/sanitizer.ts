import type { Config, WindowLike } from 'dompurify';
import type { JSDOM as JSDOMType } from 'jsdom';

import type { SafeMarkdown2HtmlOptions } from './types';

import DOMPurify from 'dompurify';

type NodeModule = typeof import('node:module');

/**
 * Load jsdom lazily without a static `require` or `node:module` import,
 * so the same build works in Node.js ESM, CJS, and browser bundles.
 */
const loadJsdom = (): { JSDOM: typeof JSDOMType } => {
  const nodeModule = globalThis.process?.getBuiltinModule?.('node:module') as
    NodeModule | undefined;
  if (!nodeModule) {
    throw new Error(
      'safe-markdown2html: no DOM window available. Pass the `window` option or run in Node.js with `jsdom` installed.',
    );
  }
  return nodeModule.createRequire(import.meta.url)('jsdom');
};

export function getWindow(options?: SafeMarkdown2HtmlOptions): WindowLike {
  if (options?.window) return options.window as WindowLike;
  if (typeof globalThis.window !== 'undefined')
    return globalThis.window as unknown as WindowLike;
  const { JSDOM } = loadJsdom();
  return new JSDOM('').window as unknown as WindowLike;
}

export interface SanitizeOptions {
  /** Add `target="_blank"` and `rel="noopener noreferrer"` to links */
  linkTargetBlank?: boolean;
  /** Keep `<style>` elements and `style` attributes */
  allowStyles?: boolean;
}

/**
 * Form controls let content collect input (e.g. a password field that posts
 * elsewhere). Markdown never produces them, except GFM task-list checkboxes,
 * which the hooks below keep.
 */
const FORM_TAGS = [
  'form',
  'button',
  'textarea',
  'select',
  'option',
  'optgroup',
];

/** Attributes kept on a GFM task-list checkbox (`<input disabled type="checkbox">`). */
const TASK_CHECKBOX_ATTRIBUTES = new Set(['type', 'checked', 'disabled']);

const isTaskCheckbox = (element: Element): boolean =>
  element.getAttribute('type')?.toLowerCase() === 'checkbox' &&
  element.hasAttribute('disabled');

export function sanitize(
  html: string,
  window: WindowLike,
  options: SanitizeOptions = {},
): string {
  const purify = DOMPurify(window);
  const config: Config = {
    FORBID_TAGS: options.allowStyles ? FORM_TAGS : [...FORM_TAGS, 'style'],
    FORBID_ATTR: options.allowStyles ? [] : ['style'],
  };

  purify.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName === 'input' && !isTaskCheckbox(node as Element)) {
      node.parentNode?.removeChild(node);
    }
  });

  purify.addHook('afterSanitizeAttributes', (element) => {
    if (element.tagName === 'INPUT') {
      for (const name of element.getAttributeNames()) {
        if (!TASK_CHECKBOX_ATTRIBUTES.has(name)) element.removeAttribute(name);
      }
      return;
    }
    if (
      options.linkTargetBlank &&
      element.tagName === 'A' &&
      element.hasAttribute('href')
    ) {
      element.setAttribute('target', '_blank');
      element.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return purify.sanitize(html, config);
}
