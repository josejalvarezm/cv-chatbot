import { Injectable } from '@angular/core';

/**
 * Manages postMessage communication and resize observation for iframe embedding.
 * Handles secure cross-origin token exchange and height synchronization with parent.
 */
@Injectable({
  providedIn: 'root'
})
export class IframeCommunicatorService {
  private resizeObserver?: ResizeObserver;
  private readonly PARENT_ORIGIN = '*'; // In production, set to specific parent domain
  private readonly DEBUG = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

  /**
   * Set up listener for postMessage events from parent window
   * @param allowedOrigins - Whitelist of origins allowed to send messages
   * @param onTokenReceived - Callback when valid Turnstile token received
   */
  setupPostMessageListener(
    allowedOrigins: string[],
    onTokenReceived: (token: string) => void
  ): void {
    window.addEventListener('message', (event) => {
      // Only process turnstile-token messages
      if (event.data?.type !== 'turnstile-token') {
        return; // Silently ignore other messages
      }
      
      // Validate sender origin for security
      if (!allowedOrigins.includes(event.origin)) {
        if (this.DEBUG) {
          console.warn('Turnstile token from untrusted origin ignored:', event.origin);
        }
        return;
      }
      
      if (event.data.token) {
        if (this.DEBUG) {
          console.log('Received Turnstile token via postMessage');
        }
        onTokenReceived(event.data.token);
      }
    });
  }

  /**
   * Set up ResizeObserver to track iframe height changes
   * @param callback - Called when iframe content resizes
   */
  setupResizeObserver(callback: () => void): void {
    try {
      this.resizeObserver = new ResizeObserver(() => {
        callback();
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
      if (this.DEBUG) {
        console.warn('ResizeObserver not supported, falling back to periodic check');
      }
      // Fallback: check height periodically
      setInterval(() => callback(), 1000);
    }
  }

  /**
   * Send current iframe height to parent window
   * Allows parent to resize iframe to fit content
   */
  postHeightToParent(): void {
    const height = document.documentElement.scrollHeight;
    
    if (window.parent) {
      window.parent.postMessage(
        { type: 'resize', height },
        this.PARENT_ORIGIN
      );
    }
  }

  /**
   * Disconnect resize observer (call on component destroy)
   */
  disconnect(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }
}
