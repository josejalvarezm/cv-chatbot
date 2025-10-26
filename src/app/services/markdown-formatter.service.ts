import { Injectable } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Converts markdown-like syntax to sanitized HTML.
 * Supports basic formatting: bold, italic, code, lists, links.
 */
@Injectable({
  providedIn: 'root'
})
export class MarkdownFormatterService {
  
  constructor(private sanitizer: DomSanitizer) {}

  /**
   * Format message text with markdown support
   * @param text - Raw text potentially containing markdown
   * @returns Sanitized HTML safe for rendering
   */
  formatMessage(text: string): SafeHtml {
    // Detect if text likely contains markdown
    const hasMarkdown = /[*_`\-]/.test(text);
    
    if (!hasMarkdown) {
      // No markdown detected, return as-is with basic HTML escaping
      return this.sanitizer.sanitize(1, this.escapeHtml(text)) || '';
    }

    // Convert markdown to HTML
    const html = this.markdownToHtml(text);
    
    // Sanitize to prevent XSS
    return this.sanitizer.sanitize(1, html) || '';
  }

  /**
   * Convert markdown-like syntax to HTML
   * Simple implementation for common patterns
   */
  private markdownToHtml(text: string): string {
    let html = text;
    
    // Bold: **text** or __text__
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
    
    // Italic: *text* or _text_
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/_(.*?)_/g, '<em>$1</em>');
    
    // Inline code: `code`
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Links: [text](url)
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
    
    // Horizontal rules
    html = html.replace(/^---$/gm, '<hr>');
    html = html.replace(/^\*\*\*$/gm, '<hr>');
    
    // Lists (simple implementation)
    html = html.replace(/^[-*]\s+(.*)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
    
    // Line breaks (preserve double newlines as paragraphs)
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';
    
    // Clean up empty paragraphs
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>\s*<\/p>/g, '');
    
    return html;
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Check if text contains markdown syntax
   */
  hasMarkdownSyntax(text: string): boolean {
    return /[*_`\-\[\]]/.test(text);
  }
}
