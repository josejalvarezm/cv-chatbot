import { Component, AfterViewInit, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage } from './services/chat.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  standalone: true
})
export class AppComponent implements OnInit, AfterViewInit, OnDestroy {
  title = 'CV Chatbot';
  currentQuestion = '';
  isLoading = false;
  private turnstileToken: string | null = null;
  
  private resizeObserver?: ResizeObserver;
  private readonly PARENT_ORIGIN = '*'; // In production, set to specific parent domain

  constructor(public chatService: ChatService) {}

  ngOnInit(): void {
    // Extract Turnstile token from URL query params
    const urlParams = new URLSearchParams(window.location.search);
    this.turnstileToken = urlParams.get('turnstile');
    
    if (!this.turnstileToken) {
      console.warn('No Turnstile token found in URL. Chat functionality may be limited.');
    }
    
    // Pass token to chat service
    this.chatService.setTurnstileToken(this.turnstileToken);
  }

  ngAfterViewInit(): void {
    // Send initial height after view initialization
    setTimeout(() => this.postHeightToParent(), 100);

    // Observe DOM changes and resize
    this.setupResizeObserver();
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  get messages(): ChatMessage[] {
    return this.chatService.getMessages();
  }

  sendQuestion(): void {
    const question = this.currentQuestion.trim();
    if (!question || this.isLoading) {
      return;
    }

    this.isLoading = true;
    this.currentQuestion = '';

    this.chatService.sendMessage(question).subscribe({
      next: (response) => {
        this.isLoading = false;
        // Extract the assistant's reply from the Worker response
        const answer = response['assistantReply'] || response.answer || response['text'] || 'Sorry, I could not process that question.';
        this.chatService.addBotMessage(answer);
        
        // Trigger resize after new message
        setTimeout(() => this.postHeightToParent(), 100);
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Chat error:', error);
        
        let errorMsg = 'Unable to connect to the assistant.';
        if (error.status === 401 || error.status === 403) {
          errorMsg = 'Authentication failed. Please refresh and try again.';
        } else if (error.status === 429) {
          errorMsg = 'Rate limit exceeded. Please wait a moment.';
        } else if (error.error?.error) {
          errorMsg = error.error.error;
        }
        
        this.chatService.addErrorMessage(errorMsg);
        setTimeout(() => this.postHeightToParent(), 100);
      }
    });
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendQuestion();
    }
  }

  private setupResizeObserver(): void {
    try {
      this.resizeObserver = new ResizeObserver(() => {
        this.postHeightToParent();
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
    } catch (error) {
      console.warn('ResizeObserver not supported, falling back to periodic check');
      // Fallback: check height periodically
      setInterval(() => this.postHeightToParent(), 1000);
    }
  }

  private postHeightToParent(): void {
    try {
      // Check if running in iframe
      if (window.parent === window) {
        return; // Not in iframe
      }

      // Calculate current content height
      const body = document.body;
      const html = document.documentElement;
      const height = Math.max(
        body.scrollHeight,
        body.offsetHeight,
        html.clientHeight,
        html.scrollHeight,
        html.offsetHeight
      );

      // Post message to parent
      window.parent.postMessage(
        {
          type: 'resize',
          height: height
        },
        this.PARENT_ORIGIN
      );
    } catch (error) {
      // Silently fail if cross-origin restrictions prevent this
      console.debug('Could not post message to parent:', error);
    }
  }
}

