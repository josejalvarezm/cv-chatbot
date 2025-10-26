import { Component, AfterViewInit, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SafeHtml } from '@angular/platform-browser';
import { ChatService, ChatMessage } from './services/chat.service';
import { SessionService } from './services/session.service';
import { MessageValidatorService } from './services/message-validator.service';
import { RateLimiterService } from './services/rate-limiter.service';
import { IframeCommunicatorService } from './services/iframe-communicator.service';
import { MarkdownFormatterService } from './services/markdown-formatter.service';
import { ClarityModule } from '@clr/angular';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, CommonModule, FormsModule, ClarityModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
  standalone: true
})
export class AppComponent implements OnInit, AfterViewInit, OnDestroy {
  title = 'CV Chatbot';
  currentQuestion = '';
  isLoading = false;
  questionCount = 0;
  validationError = '';
  rateLimitMessage = '';

  constructor(
    public chatService: ChatService,
    private sessionService: SessionService,
    private validator: MessageValidatorService,
    private rateLimiter: RateLimiterService,
    private iframeComm: IframeCommunicatorService,
    private formatter: MarkdownFormatterService
  ) {}

  ngOnInit(): void {
    // Setup postMessage listener for Turnstile token
    this.iframeComm.setupPostMessageListener(
      environment.allowedOrigins,
      (token) => this.initializeSession(token)
    );

    // Fallback: Extract Turnstile token from URL query params (legacy support)
    const urlParams = new URLSearchParams(window.location.search);
    const turnstileToken = urlParams.get('turnstile');
    
    if (turnstileToken) {
      // Legacy token support - no console warning to keep production clean
      this.initializeSession(turnstileToken);
    }
  }

  ngAfterViewInit(): void {
    // Send initial height after view initialization
    setTimeout(() => this.iframeComm.postHeightToParent(), 100);

    // Observe DOM changes and resize
    this.iframeComm.setupResizeObserver(() => this.iframeComm.postHeightToParent());
  }

  ngOnDestroy(): void {
    this.iframeComm.disconnect();
  }

  get messages(): ChatMessage[] {
    return this.chatService.getMessages();
  }

  /**
   * Initialize session by exchanging Turnstile token for JWT
   */
  private initializeSession(turnstileToken: string): void {
    this.sessionService.initializeSession(turnstileToken).subscribe({
      next: () => {
        // Session initialized successfully (logged in SessionService only if DEBUG)
      },
      error: (error) => {
        // Only log errors in development
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          console.error('Session initialization failed:', error);
        }
        
        let errorMsg = 'Failed to initialize secure session.';
        if (error.status === 403) {
          errorMsg = 'Human verification failed. Please refresh the page and try again.';
        } else if (error.error?.message) {
          errorMsg = error.error.message;
        }
        
        this.chatService.addErrorMessage(errorMsg);
        setTimeout(() => this.iframeComm.postHeightToParent(), 100);
      }
    });
  }

  sendQuestion(): void {
    const question = this.currentQuestion.trim();
    
    // Clear previous validation errors
    this.validationError = '';
    this.rateLimitMessage = '';
    
    // Empty message check
    if (!question) {
      return;
    }
    
    // Loading state check
    if (this.isLoading) {
      this.validationError = 'Please wait for the current response to complete.';
      return;
    }
    
    // Validate message (length, session limit)
    const validation = this.validator.validateMessage(question, this.questionCount);
    if (!validation.valid) {
      this.validationError = validation.error!;
      if (this.questionCount >= 20) {
        // Add error message to chat for session limit
        this.chatService.addErrorMessage(validation.error!);
        setTimeout(() => this.iframeComm.postHeightToParent(), 100);
      }
      return;
    }
    
    // Check rate limiting
    if (!this.rateLimiter.canSend()) {
      const remainingSeconds = this.rateLimiter.getRemainingCooldown();
      this.rateLimitMessage = `Please wait ${remainingSeconds}s before sending another message.`;
      return;
    }

    // Check session validity
    if (!this.sessionService.isSessionValid()) {
      this.chatService.addErrorMessage('Your session has expired. Please refresh the page.');
      setTimeout(() => this.iframeComm.postHeightToParent(), 100);
      return;
    }

    // All validations passed - proceed with sending
    this.isLoading = true;
    const questionToSend = question;
    this.currentQuestion = '';
    this.rateLimiter.recordSend();
    this.questionCount++;

    // Send the question with JWT session token
    this.chatService.sendMessage(questionToSend, this.sessionService.getSessionToken()).subscribe({
      next: (response) => {
        this.isLoading = false;
        
        // Check if response contains an error (e.g., out of business hours)
        if (response.error) {
          this.chatService.addErrorMessage(response.error);
        } else {
          // Extract the assistant's reply from the Worker response
          const answer = response['assistantReply'] || response.answer || response['text'] || 'Sorry, I could not process that question.';
          
          // Use MarkdownFormatterService to handle formatting
          this.chatService.addBotMessage(answer, true);
        }
        
        // Trigger resize after new message
        setTimeout(() => this.iframeComm.postHeightToParent(), 100);
      },
      error: (error) => {
        this.isLoading = false;
        
        // Only log errors in development
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
          console.error('Chat error:', error);
        }
        
        // First check if there's a specific error message in the response body
        let errorMsg = 'Unable to connect to the assistant.';
        
        if (error.error?.error) {
          // Use the specific error message from the Worker (e.g., business hours)
          errorMsg = error.error.error;
        } else if (error.status === 401) {
          errorMsg = 'Your session has expired. Please refresh the page.';
          this.sessionService.clearSession();
        } else if (error.status === 403) {
          // Check for message in error response
          errorMsg = error.error?.message || 'Authentication failed. Please refresh and try again.';
        } else if (error.status === 429) {
          errorMsg = 'Rate limit exceeded. Please wait a moment.';
        }
        
        this.chatService.addErrorMessage(errorMsg);
        setTimeout(() => this.iframeComm.postHeightToParent(), 100);
      }
    });
  }

  // Getter for send button state
  get canSend(): boolean {
    const question = this.currentQuestion.trim();
    if (!question || this.isLoading) return false;
    
    // Use validator and rate limiter
    const validation = this.validator.validateMessage(question, this.questionCount);
    if (!validation.valid) return false;
    
    if (!this.rateLimiter.canSend()) return false;
    
    return true;
  }

  // Character count helper
  get characterCount(): number {
    return this.currentQuestion.length;
  }

  // Session progress helper
  get questionsRemaining(): number {
    return this.validator.getRemainingQuestions(this.questionCount);
  }

  onKeyPress(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendQuestion();
    }
  }

  // Format bot message using MarkdownFormatterService
  formatBotMessage(text: string): SafeHtml {
    return this.formatter.formatMessage(text);
  }
}

