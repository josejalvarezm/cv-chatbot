import { Injectable } from '@angular/core';

/**
 * Configuration for rate limiting
 */
export class RateLimitConfig {
  /** Cooldown period between messages in milliseconds (prevents spam) */
  static readonly COOLDOWN_MS = 2000; // 2 seconds
}

/**
 * Implements rate limiting to prevent message spam.
 * Enforces minimum time delay between consecutive requests.
 */
@Injectable({
  providedIn: 'root'
})
export class RateLimiterService {
  private lastSendTime = 0;

  /**
   * Check if enough time has passed since last message
   * @returns true if message can be sent, false if still in cooldown
   */
  canSend(): boolean {
    if (this.lastSendTime === 0) {
      return true; // First message, no cooldown
    }

    const now = Date.now();
    const timeSinceLastSend = now - this.lastSendTime;
    return timeSinceLastSend >= RateLimitConfig.COOLDOWN_MS;
  }

  /**
   * Get remaining cooldown time in seconds
   * @returns Seconds remaining in cooldown, or 0 if ready
   */
  getRemainingCooldown(): number {
    if (this.lastSendTime === 0) {
      return 0;
    }

    const now = Date.now();
    const timeSinceLastSend = now - this.lastSendTime;
    const remainingMs = RateLimitConfig.COOLDOWN_MS - timeSinceLastSend;
    
    if (remainingMs <= 0) {
      return 0;
    }

    return Math.ceil(remainingMs / 1000);
  }

  /**
   * Record that a message was sent (starts cooldown timer)
   */
  recordSend(): void {
    this.lastSendTime = Date.now();
  }

  /**
   * Reset rate limiter (e.g., when session expires)
   */
  reset(): void {
    this.lastSendTime = 0;
  }
}
