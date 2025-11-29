import { Component, AfterViewInit, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ClarityModule } from '@clr/angular';

import { ChatService, ChatMessage } from './services/chat.service';
import { SessionService } from './services/session.service';
import { ValidationService } from './services/validation.service';
import { MarkdownService } from './services/markdown.service';
import { IframeCommunicationService } from './services/iframe-communication.service';

/**
 * Main chat component
 * Refactored to follow SOLID principles - delegates concerns to dedicated services
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule, ClarityModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  standalone: true
})
export class AppComponent implements OnInit, AfterViewInit {
  // Injected services
  readonly chatService = inject(ChatService);
  readonly sessionService = inject(SessionService);
  private readonly validationService = inject(ValidationService);
  private readonly markdownService = inject(MarkdownService);
  private readonly iframeService = inject(IframeCommunicationService);
  private readonly sanitizer = inject(DomSanitizer);

  // UI state
  title = 'CV Chatbot';
  currentQuestion = '';
  isLoading = false;
  validationError = '';
  rateLimitMessage = '';

  // Rate limiting state
  private lastSendTime = 0;
  questionCount = 0;

  ngOnInit(): void {
    // Setup postMessage listener for Turnstile token from parent iframe
    this.iframeService.setupPostMessageListener((token) => {
      this.initializeSessionWithToken(token);
    });

    // Fallback: Check URL params for legacy support
    const urlToken = this.sessionService.extractTurnstileTokenFromUrl();
    if (urlToken) {
      this.initializeSessionWithToken(urlToken);
    }
  }

  ngAfterViewInit(): void {
    this.iframeService.initialize();
  }

  get messages(): ChatMessage[] {
    return this.chatService.getMessages();
  }

  get canSend(): boolean {
    return this.validationService.canSend(
      this.currentQuestion,
      this.isLoading,
      this.questionCount,
      this.lastSendTime
    );
  }

  get characterCount(): number {
    return this.currentQuestion.length;
  }

  get questionsRemaining(): number {
    const config = this.validationService.getConfig();
    return Math.max(0, config.session.maxQuestions - this.questionCount);
  }

  get maxQuestionLength(): number {
    return this.validationService.getConfig().question.maxLength;
  }

  /**
   * Initialize session with Turnstile token
   */
  private initializeSessionWithToken(turnstileToken: string): void {
    // Don't initialize if already active
    if (this.sessionService.state === 'active' || this.sessionService.state === 'initializing') {
      return;
    }

    this.sessionService.initialize(turnstileToken).subscribe({
      next: () => {
        console.log('Session initialized successfully');
      },
      error: () => {
        const error = this.sessionService.error;
        if (error) {
          this.chatService.addErrorMessage(error);
        }
        this.iframeService.requestHeightUpdate();
      }
    });
  }

  /**
   * Send a question to the chat service
   */
  sendQuestion(): void {
    const question = this.currentQuestion.trim();
    
    // Clear previous errors
    this.validationError = '';
    this.rateLimitMessage = '';

    // Validate input
    const validation = this.validationService.validateQuestion(
      question,
      this.isLoading,
      this.questionCount,
      this.lastSendTime
    );

    if (!validation.isValid) {
      if (validation.isRateLimited) {
        this.rateLimitMessage = validation.error ?? '';
      } else {
        this.validationError = validation.error ?? '';
      }
      return;
    }

    // Check session validity
    if (!this.sessionService.isValid()) {
      this.chatService.addErrorMessage('Your session has expired. Please refresh the page.');
      this.iframeService.requestHeightUpdate();
      return;
    }

    // Proceed with sending
    this.isLoading = true;
    this.currentQuestion = '';
    this.lastSendTime = Date.now();
    this.questionCount++;

    this.chatService.sendMessage(question).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.handleResponse(response);
        this.iframeService.requestHeightUpdate();
      },
      error: (error) => {
        this.isLoading = false;
        this.handleError(error);
        this.iframeService.requestHeightUpdate();
      }
    });
  }

  /**
   * Handle successful response from API
   */
  private handleResponse(response: { error?: string; assistantReply?: string; answer?: string; text?: string }): void {
    if (response.error) {
      this.chatService.addErrorMessage(response.error);
      return;
    }

    let answer = response.assistantReply ?? response.answer ?? response.text ?? 
      'Sorry, I could not process that question.';

    if (this.markdownService.hasMarkdown(answer)) {
      answer = this.markdownService.toHtml(answer);
      this.chatService.addBotMessage(answer, true);
    } else {
      this.chatService.addBotMessage(answer, false);
    }
  }

  /**
   * Handle API error
   */
  private handleError(error: { status?: number; error?: { error?: string; message?: string } }): void {
    console.error('Chat error:', error);

    let errorMsg = 'Unable to connect to the assistant.';

    if (error.error?.error) {
      errorMsg = error.error.error;
    } else if (error.status === 401) {
      errorMsg = 'Your session has expired. Please refresh the page.';
      this.sessionService.clear();
    } else if (error.status === 403) {
      errorMsg = error.error?.message ?? 'Authentication failed. Please refresh and try again.';
    } else if (error.status === 429) {
      errorMsg = 'Rate limit exceeded. Please wait a moment.';
    }

    this.chatService.addErrorMessage(errorMsg);
  }

  /**
   * Handle keyboard events
   */
  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendQuestion();
    }
  }

  /**
   * Sanitize HTML content for safe rendering
   */
  sanitizeHtml(html: string): SafeHtml {
    return this.sanitizer.sanitize(1, html) ?? '';
  }
}
