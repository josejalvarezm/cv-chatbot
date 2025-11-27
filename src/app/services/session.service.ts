import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { VALIDATION_CONFIG, ValidationConfig, DEFAULT_VALIDATION_CONFIG } from '../config/validation.config';

export interface SessionResponse {
  success: boolean;
  token: string;
  expiresIn: number;
  expiresAt: string;
}

export type SessionState = 'uninitialized' | 'initializing' | 'active' | 'expired' | 'error';

/**
 * Service responsible for managing session lifecycle
 * Handles Turnstile token exchange and JWT session management
 * Follows Single Responsibility Principle
 */
@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly config: ValidationConfig;

  private sessionToken: string | null = null;
  private sessionExpiresAt: number | null = null;
  
  private readonly stateSubject = new BehaviorSubject<SessionState>('uninitialized');
  private readonly errorSubject = new BehaviorSubject<string | null>(null);

  /** Observable of current session state */
  readonly state$ = this.stateSubject.asObservable();
  
  /** Observable of session error messages */
  readonly error$ = this.errorSubject.asObservable();

  constructor() {
    const injectedConfig = inject(VALIDATION_CONFIG, { optional: true });
    this.config = injectedConfig ?? DEFAULT_VALIDATION_CONFIG;
  }

  /**
   * Get current session state
   */
  get state(): SessionState {
    return this.stateSubject.value;
  }

  /**
   * Get current error message
   */
  get error(): string | null {
    return this.errorSubject.value;
  }

  /**
   * Check if session is currently valid
   */
  isValid(): boolean {
    if (!this.sessionToken || !this.sessionExpiresAt) {
      return false;
    }
    
    // Consider token invalid before actual expiry to avoid edge cases
    const bufferMs = this.config.session.tokenExpiryBufferMs;
    return Date.now() < (this.sessionExpiresAt - bufferMs);
  }

  /**
   * Get the session token for API calls
   */
  getToken(): string | null {
    return this.isValid() ? this.sessionToken : null;
  }

  /**
   * Initialize session by exchanging Turnstile token for JWT
   */
  initialize(turnstileToken: string): Observable<SessionResponse> {
    if (this.state === 'initializing') {
      throw new Error('Session initialization already in progress');
    }

    this.stateSubject.next('initializing');
    this.errorSubject.next(null);

    const sessionEndpoint = environment.workerEndpoint.replace('/query', '/session');
    const options = {
      headers: {
        'X-Turnstile-Token': turnstileToken
      }
    };

    return this.http.post<SessionResponse>(sessionEndpoint, {}, options).pipe(
      tap((response) => {
        this.setToken(response.token, response.expiresAt);
        this.stateSubject.next('active');
        console.log(`Session initialized. Expires in ${response.expiresIn}s`);
      }),
      catchError((error) => {
        this.stateSubject.next('error');
        
        let errorMsg = 'Failed to initialize secure session.';
        if (error.status === 403) {
          errorMsg = 'Human verification failed. Please refresh the page and try again.';
        } else if (error.error?.message) {
          errorMsg = error.error.message;
        }
        
        this.errorSubject.next(errorMsg);
        throw error;
      })
    );
  }

  /**
   * Set the session token (used after successful initialization)
   */
  private setToken(token: string, expiresAt: string): void {
    this.sessionToken = token;
    this.sessionExpiresAt = new Date(expiresAt).getTime();
  }

  /**
   * Clear the current session
   */
  clear(): void {
    this.sessionToken = null;
    this.sessionExpiresAt = null;
    this.stateSubject.next('expired');
    this.errorSubject.next(null);
  }

  /**
   * Extract Turnstile token from URL query params
   */
  extractTurnstileTokenFromUrl(): string | null {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('turnstile');
  }
}
