import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface SessionResponse {
  success: boolean;
  token: string;
  expiresIn: number;
  expiresAt: string;
}

/**
 * Manages JWT session lifecycle for authenticated chat requests.
 * Handles Turnstile token exchange, session validation, and expiry tracking.
 */
@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private sessionToken: string | null = null;
  private sessionExpiresAt: number | null = null;
  private sessionInitialized = false;
  private sessionInitializing = false;
  private readonly DEBUG = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  
  /** Safety margin before expiry (1 minute) to avoid edge cases */
  private readonly EXPIRY_BUFFER_MS = 60000;

  constructor(private http: HttpClient) {}

  /**
   * Exchange Turnstile token for JWT session token.
   * @param turnstileToken - Token received from Cloudflare Turnstile
   * @returns Observable of session response containing JWT
   */
  initializeSession(turnstileToken: string): Observable<SessionResponse> {
    if (this.sessionInitializing || this.sessionInitialized) {
      throw new Error('Session already initialized or initializing');
    }

    this.sessionInitializing = true;
    if (this.DEBUG) console.log('Initializing session with Turnstile token...');

    const sessionEndpoint = environment.workerEndpoint.replace('/query', '/session');
    const options = {
      headers: {
        'X-Turnstile-Token': turnstileToken
      }
    };

    return this.http.post<SessionResponse>(sessionEndpoint, {}, options).pipe(
      tap({
        next: (response) => {
          this.setSessionToken(response.token, response.expiresAt);
          this.sessionInitialized = true;
          this.sessionInitializing = false;
          if (this.DEBUG) console.log(`Session initialized. Expires in ${response.expiresIn} seconds.`);
        },
        error: () => {
          this.sessionInitializing = false;
        }
      })
    );
  }

  /**
   * Store session token and expiry timestamp
   */
  setSessionToken(token: string, expiresAt: string): void {
    this.sessionToken = token;
    this.sessionExpiresAt = new Date(expiresAt).getTime();
    if (this.DEBUG) console.log('Session token set, expires at:', expiresAt);
  }

  /**
   * Get current session token
   */
  getSessionToken(): string | null {
    return this.sessionToken;
  }

  /**
   * Check if session is valid (not expired)
   * @returns true if session exists and hasn't expired
   */
  isSessionValid(): boolean {
    if (!this.sessionToken || !this.sessionExpiresAt) {
      return false;
    }
    
    // Consider token invalid 1 minute before actual expiry to avoid edge cases
    return Date.now() < (this.sessionExpiresAt - this.EXPIRY_BUFFER_MS);
  }

  /**
   * Check if session is initialized
   */
  isInitialized(): boolean {
    return this.sessionInitialized;
  }

  /**
   * Check if session is currently initializing
   */
  isInitializing(): boolean {
    return this.sessionInitializing;
  }

  /**
   * Clear session token and reset state
   */
  clearSession(): void {
    this.sessionToken = null;
    this.sessionExpiresAt = null;
    this.sessionInitialized = false;
    this.sessionInitializing = false;
  }
}
