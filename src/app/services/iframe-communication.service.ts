import { Injectable, OnDestroy, InjectionToken, inject } from '@angular/core';

export interface IframeConfig {
  parentOrigin: string;
  fallbackCheckIntervalMs: number;
}

export const IFRAME_CONFIG = new InjectionToken<IframeConfig>('IFRAME_CONFIG');

export const DEFAULT_IFRAME_CONFIG: IframeConfig = {
  parentOrigin: '*', // In production, set to specific parent domain
  fallbackCheckIntervalMs: 1000
};

/**
 * Service responsible for iframe communication and resize handling
 * Follows Single Responsibility Principle
 */
@Injectable({
  providedIn: 'root'
})
export class IframeCommunicationService implements OnDestroy {
  private readonly config: IframeConfig;
  private resizeObserver?: ResizeObserver;
  private fallbackInterval?: ReturnType<typeof setInterval>;
  private initialized = false;

  constructor() {
    const injectedConfig = inject(IFRAME_CONFIG, { optional: true });
    this.config = injectedConfig ?? DEFAULT_IFRAME_CONFIG;
  }

  /**
   * Initialize resize observer for automatic height updates
   */
  initialize(): void {
    if (this.initialized) {
      return;
    }

    this.initialized = true;
    this.setupResizeObserver();
    
    // Send initial height after a short delay
    setTimeout(() => this.postHeight(), 100);
  }

  /**
   * Check if running inside an iframe
   */
  isInIframe(): boolean {
    try {
      return window.parent !== window;
    } catch {
      return true; // Cross-origin restriction means we're in an iframe
    }
  }

  /**
   * Post current height to parent window
   */
  postHeight(): void {
    if (!this.isInIframe()) {
      return;
    }

    try {
      const height = this.calculateHeight();
      
      window.parent.postMessage(
        { type: 'resize', height },
        this.config.parentOrigin
      );
    } catch (error) {
      // Silently fail if cross-origin restrictions prevent this
      console.debug('Could not post message to parent:', error);
    }
  }

  /**
   * Request a height update after content changes
   */
  requestHeightUpdate(delayMs = 100): void {
    setTimeout(() => this.postHeight(), delayMs);
  }

  /**
   * Calculate current content height
   */
  private calculateHeight(): number {
    const body = document.body;
    const html = document.documentElement;
    
    return Math.max(
      body.scrollHeight,
      body.offsetHeight,
      html.clientHeight,
      html.scrollHeight,
      html.offsetHeight
    );
  }

  /**
   * Setup ResizeObserver for automatic height updates
   */
  private setupResizeObserver(): void {
    try {
      this.resizeObserver = new ResizeObserver(() => {
        this.postHeight();
      });

      // Observe the document body for size changes
      if (document.body) {
        this.resizeObserver.observe(document.body);
      }

      // Also observe the root element
      const appRoot = document.querySelector('app-root');
      if (appRoot) {
        this.resizeObserver.observe(appRoot as Element);
      }
    } catch {
      console.warn('ResizeObserver not supported, falling back to periodic check');
      this.setupFallback();
    }
  }

  /**
   * Fallback: check height periodically if ResizeObserver not supported
   */
  private setupFallback(): void {
    this.fallbackInterval = setInterval(
      () => this.postHeight(),
      this.config.fallbackCheckIntervalMs
    );
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
    }
  }
}
