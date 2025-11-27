import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SessionService } from './session.service';

export interface ChatMessage {
  text: string;
  isUser: boolean;
  timestamp: Date;
  isHtml?: boolean;
}

export interface WorkerResponse {
  answer?: string;
  error?: string;
  assistantReply?: string;
  text?: string;
}

/**
 * Service responsible for managing chat messages and API communication
 * Follows Single Responsibility - only handles message store and API calls
 */
@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private readonly http = inject(HttpClient);
  private readonly sessionService = inject(SessionService);
  
  private messages: ChatMessage[] = [];

  constructor() {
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

  sendMessage(question: string): Observable<WorkerResponse> {
    // Add user message to chat
    this.messages.push({
      text: question,
      isUser: true,
      timestamp: new Date()
    });

    // Call Worker API with session JWT in Authorization header
    const params = new HttpParams().set('q', question);
    const token = this.sessionService.getToken();
    
    const options: { params: HttpParams; headers?: Record<string, string> } = { params };
    
    if (token) {
      options.headers = {
        'Authorization': `Bearer ${token}`
      };
    }
    
    return this.http.get<WorkerResponse>(environment.workerEndpoint, options);
  }

  addBotMessage(text: string, isHtml = false): void {
    this.messages.push({
      text,
      isUser: false,
      timestamp: new Date(),
      isHtml
    });
  }

  addErrorMessage(error: string): void {
    this.messages.push({
      text: error,
      isUser: false,
      timestamp: new Date(),
      isHtml: false
    });
  }

  clearMessages(): void {
    this.messages = [{
      text: "Hello! I'm your CV assistant. Ask me anything about Jose Alvarez's experience, skills, or background.",
      isUser: false,
      timestamp: new Date()
    }];
  }
}
