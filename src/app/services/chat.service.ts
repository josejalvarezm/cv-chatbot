import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  text: string;
  isUser: boolean;
  timestamp: Date;
  isHtml?: boolean; // Flag to indicate if text contains HTML/markdown
}

export interface WorkerResponse {
  answer?: string;
  error?: string;
  [key: string]: any;
}

export interface SessionResponse {
  success: boolean;
  token: string;
  expiresIn: number;
  expiresAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private messages: ChatMessage[] = [];
  private sessionToken: string | null = null;
  private sessionExpiresAt: number | null = null;

  constructor(private http: HttpClient) {
    // Add initial bot message
    this.messages.push({
      text: "Hello! I'm your CV assistant. Ask me anything about Jose Alvarez's experience, skills, or background.",
      isUser: false,
      timestamp: new Date()
    });
  }

  /**
   * Initialize session by exchanging Turnstile token for JWT
   */
  initializeSession(turnstileToken: string): Observable<SessionResponse> {
    const options = {
      headers: {
        'X-Turnstile-Token': turnstileToken
      }
    };
    
    // Replace /query with /session in the endpoint
    const sessionEndpoint = environment.workerEndpoint.replace('/query', '/session');
    return this.http.post<SessionResponse>(sessionEndpoint, {}, options);
  }

  /**
   * Set the session token received from the worker
   */
  setSessionToken(token: string, expiresAt: string): void {
    this.sessionToken = token;
    this.sessionExpiresAt = new Date(expiresAt).getTime();
    console.log('Session token set, expires at:', expiresAt);
  }

  /**
   * Check if session token is still valid
   */
  isSessionValid(): boolean {
    if (!this.sessionToken || !this.sessionExpiresAt) {
      return false;
    }
    
    // Consider token invalid 1 minute before actual expiry to avoid edge cases
    return Date.now() < (this.sessionExpiresAt - 60000);
  }

  /**
   * Clear session token
   */
  clearSession(): void {
    this.sessionToken = null;
    this.sessionExpiresAt = null;
  }

  getMessages(): ChatMessage[] {
    return this.messages;
  }

  sendMessage(question: string): Observable<WorkerResponse> {
    // Add user message to chat
    this.messages.push({
      text: question,
      isUser: true,
      timestamp: new Date()
    });

    // Call Worker API with session JWT in Authorization header
    let params = new HttpParams().set('q', question);
    
    const options: any = { params };
    
    // Add session token to Authorization header if available
    if (this.sessionToken) {
      options.headers = {
        'Authorization': `Bearer ${this.sessionToken}`
      };
    }
    
    return this.http.get<WorkerResponse>(environment.workerEndpoint, options);
  }

  addBotMessage(text: string, isHtml: boolean = false): void {
    this.messages.push({
      text,
      isUser: false,
      timestamp: new Date(),
      isHtml
    });
  }

  addErrorMessage(error: string): void {
    this.messages.push({
      text: `Error: ${error}`,
      isUser: false,
      timestamp: new Date(),
      isHtml: false
    });
  }
}
