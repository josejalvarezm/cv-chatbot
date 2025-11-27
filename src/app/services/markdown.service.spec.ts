import { TestBed } from '@angular/core/testing';
import { MarkdownService, MARKDOWN_RULES, MarkdownRule } from './markdown.service';

describe('MarkdownService', () => {
  let service: MarkdownService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MarkdownService]
    });
    service = TestBed.inject(MarkdownService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('toHtml', () => {
    it('should convert bold text with **', () => {
      const result = service.toHtml('This is **bold** text');
      expect(result).toContain('<strong>bold</strong>');
    });

    it('should convert bold text with __', () => {
      const result = service.toHtml('This is __bold__ text');
      expect(result).toContain('<strong>bold</strong>');
    });

    it('should convert italic text with *', () => {
      const result = service.toHtml('This is *italic* text');
      expect(result).toContain('<em>italic</em>');
    });

    it('should convert italic text with _', () => {
      const result = service.toHtml('This is _italic_ text');
      expect(result).toContain('<em>italic</em>');
    });

    it('should convert inline code', () => {
      const result = service.toHtml('Use `code` here');
      expect(result).toContain('<code>code</code>');
    });

    it('should convert list items', () => {
      const result = service.toHtml('- First item\n- Second item');
      expect(result).toContain('<li>First item</li>');
      expect(result).toContain('<li>Second item</li>');
      expect(result).toContain('<ul>');
    });

    it('should convert newlines to <br>', () => {
      const result = service.toHtml('Line 1\nLine 2');
      expect(result).toContain('<br>');
    });

    it('should handle plain text', () => {
      const result = service.toHtml('Plain text here');
      expect(result).toBe('Plain text here');
    });
  });

  describe('hasMarkdown', () => {
    it('should detect bold markers', () => {
      expect(service.hasMarkdown('**bold**')).toBeTrue();
    });

    it('should detect italic markers', () => {
      expect(service.hasMarkdown('*italic*')).toBeTrue();
    });

    it('should detect code markers', () => {
      expect(service.hasMarkdown('`code`')).toBeTrue();
    });

    it('should detect list markers', () => {
      expect(service.hasMarkdown('- item')).toBeTrue();
    });

    it('should return false for plain text', () => {
      expect(service.hasMarkdown('Plain text')).toBeFalse();
    });
  });

  describe('custom rules', () => {
    it('should allow adding custom rules', () => {
      service.addRule({
        pattern: /~~(.*?)~~/g,
        replacement: '<del>$1</del>'
      });
      
      const result = service.toHtml('This is ~~strikethrough~~ text');
      expect(result).toContain('<del>strikethrough</del>');
    });
  });

  describe('with custom rules injection', () => {
    it('should use injected rules', () => {
      const customRules: MarkdownRule[] = [
        { pattern: /@@(.*?)@@/g, replacement: '<mark>$1</mark>' }
      ];

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          MarkdownService,
          { provide: MARKDOWN_RULES, useValue: customRules }
        ]
      });

      const customService = TestBed.inject(MarkdownService);
      const result = customService.toHtml('@@highlighted@@');
      expect(result).toContain('<mark>highlighted</mark>');
    });
  });
});
