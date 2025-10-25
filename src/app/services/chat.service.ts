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

/**
 * Manages chat message history and API communication.
 * Does NOT handle session management - see SessionService for that.
 */
@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private messages: ChatMessage[] = [];

  constructor(private http: HttpClient) {
    // Add initial bot message
    this.messages.push({
      text: "Hello! I'm your CV assistant. Ask me anything about Jose Alvarez's experience, skills, or background.",
      isUser: false,
      timestamp: new Date()
    });
  }

  getMessages(): ChatMessage[] {
    return this.messages;
  }

  /**
   * Send message to Worker API with JWT session token
   * @param question - User's question
   * @param sessionToken - JWT token from SessionService
   */
  sendMessage(question: string, sessionToken: string | null): Observable<WorkerResponse> {
    // Add user message to chat
    this.messages.push({
      text: question,
      isUser: true,
      timestamp: new Date()
    });

    // Call Worker API with session JWT in Authorization header
    const params = new HttpParams().set('q', question);
    
    const options: any = { params };
    
    // Add session token to Authorization header if available
    if (sessionToken) {
      options.headers = {
        'Authorization': `Bearer ${sessionToken}`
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
      text: `${error}`,
      isUser: false,
      timestamp: new Date(),
      isHtml: false
    });
  }

  /**
   * Clear all messages (e.g., when starting new session)
   */
  clearMessages(): void {
    this.messages = [];
  }
}
