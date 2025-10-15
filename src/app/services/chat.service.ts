import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  text: string;
  isUser: boolean;
  timestamp: Date;
}

export interface WorkerResponse {
  answer?: string;
  error?: string;
  [key: string]: any;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private messages: ChatMessage[] = [];
  private turnstileToken: string | null = null;

  constructor(private http: HttpClient) {
    // Add initial bot message
    this.messages.push({
      text: "Hello! I'm your CV assistant. Ask me anything about Jose Alvarez's experience, skills, or background.",
      isUser: false,
      timestamp: new Date()
    });
  }

  setTurnstileToken(token: string | null): void {
    this.turnstileToken = token;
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

    // Call Worker API with Turnstile token in custom header
    let params = new HttpParams().set('q', question);
    
    const options: any = { params };
    
    // Add Turnstile token to headers if available
    if (this.turnstileToken) {
      options.headers = {
        'X-Turnstile-Token': this.turnstileToken
      };
    }
    
    return this.http.get<WorkerResponse>(environment.workerEndpoint, options);
  }

  addBotMessage(text: string): void {
    this.messages.push({
      text,
      isUser: false,
      timestamp: new Date()
    });
  }

  addErrorMessage(error: string): void {
    this.messages.push({
      text: `Error: ${error}. Please try again.`,
      isUser: false,
      timestamp: new Date()
    });
  }
}
