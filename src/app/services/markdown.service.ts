import { Injectable, InjectionToken, inject } from '@angular/core';

/**
 * A markdown transformation rule
 */
export interface MarkdownRule {
  pattern: RegExp;
  replacement: string;
}

export const MARKDOWN_RULES = new InjectionToken<MarkdownRule[]>('MARKDOWN_RULES');

/**
 * Default markdown transformation rules
 */
export const DEFAULT_MARKDOWN_RULES: MarkdownRule[] = [
  // Bold: **text** or __text__
  { pattern: /\*\*(.*?)\*\*/g, replacement: '<strong>$1</strong>' },
  { pattern: /__(.*?)__/g, replacement: '<strong>$1</strong>' },
  
  // Italic: *text* or _text_
  { pattern: /\*(.*?)\*/g, replacement: '<em>$1</em>' },
  { pattern: /_(.*?)_/g, replacement: '<em>$1</em>' },
  
  // Code: `text`
  { pattern: /`(.*?)`/g, replacement: '<code>$1</code>' },
  
  // Lists: - item or * item (at line start)
  { pattern: /^[-*]\s+(.*)$/gm, replacement: '<li>$1</li>' },
];

/**
 * Service responsible for converting markdown to HTML
 * Follows Single Responsibility and Open/Closed principles
 */
@Injectable({
  providedIn: 'root'
})
export class MarkdownService {
  private readonly rules: MarkdownRule[];

  constructor() {
    const injectedRules = inject(MARKDOWN_RULES, { optional: true });
    this.rules = injectedRules ?? DEFAULT_MARKDOWN_RULES;
  }

  /**
   * Convert markdown-like syntax to HTML
   */
  toHtml(text: string): string {
    let html = text;

    // Apply all transformation rules
    for (const rule of this.rules) {
      html = html.replace(rule.pattern, rule.replacement);
    }

    // Wrap consecutive <li> elements in <ul>
    html = this.wrapListItems(html);

    // Convert line breaks
    html = html.replace(/\n/g, '<br>');

    return html;
  }

  /**
   * Check if text contains markdown that should be converted
   */
  hasMarkdown(text: string): boolean {
    return /[*_`-]/.test(text);
  }

  /**
   * Wrap consecutive list items in <ul> tags
   */
  private wrapListItems(html: string): string {
    // Find consecutive <li> elements and wrap in <ul>
    return html.replace(/(<li>.*<\/li>(\s*<li>.*<\/li>)*)/gs, '<ul>$1</ul>');
  }

  /**
   * Add a custom markdown rule (for extension)
   */
  addRule(rule: MarkdownRule): void {
    this.rules.push(rule);
  }
}
