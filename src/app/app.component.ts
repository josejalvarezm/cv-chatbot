import { Component, AfterViewInit, OnDestroy, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ChatService, ChatMessage } from './services/chat.service';
import { SessionService } from './services/session.service';
import { MessageValidatorService } from './services/message-validator.service';
import { RateLimiterService } from './services/rate-limiter.service';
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
  
  private readonly DEBUG = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  private resizeObserver?: ResizeObserver;
  private readonly PARENT_ORIGIN = '*'; // In production, set to specific parent domain

  constructor(
    public chatService: ChatService,
    private sessionService: SessionService,
    private validator: MessageValidatorService,
    private rateLimiter: RateLimiterService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    // Security: Listen for Turnstile token via postMessage (secure cross-origin transport)
    window.addEventListener('message', (event) => {
      // Only process our specific message type to avoid spam from other iframes
      if (event.data?.type !== 'turnstile-token') {
        return; // Silently ignore other messages (Turnstile, analytics, etc.)
      }
      
      // Validate sender origin for security (from environment config)
      if (!environment.allowedOrigins.includes(event.origin)) {
        if (this.DEBUG) console.warn('Turnstile token from untrusted origin ignored:', event.origin);
        return;
      }
      
      if (event.data.token) {
        if (this.DEBUG) console.log('Received Turnstile token via postMessage');
        this.initializeSession(event.data.token);
      }
    });

    // Fallback: Extract Turnstile token from URL query params (legacy support)
    const urlParams = new URLSearchParams(window.location.search);
    const turnstileToken = urlParams.get('turnstile');
    
    if (turnstileToken) {
      if (this.DEBUG) console.warn('Using legacy URL token (should migrate to postMessage)');
      this.initializeSession(turnstileToken);
    } else if (this.DEBUG) {
      console.log('Waiting for postMessage token...');
    }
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

  /**
   * Initialize session by exchanging Turnstile token for JWT
   */
  private initializeSession(turnstileToken: string): void {
    this.sessionService.initializeSession(turnstileToken).subscribe({
      next: () => {
        // Session initialized successfully (logged in SessionService)
      },
      error: (error) => {
        if (this.DEBUG) console.error('Session initialization failed:', error);
        
        let errorMsg = 'Failed to initialize secure session.';
        if (error.status === 403) {
          errorMsg = 'Human verification failed. Please refresh the page and try again.';
        } else if (error.error?.message) {
          errorMsg = error.error.message;
        }
        
        this.chatService.addErrorMessage(errorMsg);
        setTimeout(() => this.postHeightToParent(), 100);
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
        setTimeout(() => this.postHeightToParent(), 100);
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
      setTimeout(() => this.postHeightToParent(), 100);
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
          let answer = response['assistantReply'] || response.answer || response['text'] || 'Sorry, I could not process that question.';
          
          // Check if answer contains markdown and convert to HTML
          const hasMarkdown = /[*_`\-]/.test(answer);
          if (hasMarkdown) {
            answer = this.markdownToHtml(answer);
            this.chatService.addBotMessage(answer, true); // Mark as HTML
          } else {
            this.chatService.addBotMessage(answer, false);
          }
        }
        
        // Trigger resize after new message
        setTimeout(() => this.postHeightToParent(), 100);
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Chat error:', error);
        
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
        setTimeout(() => this.postHeightToParent(), 100);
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

  /**
   * Sanitize HTML content for safe rendering
   */
  sanitizeHtml(html: string): SafeHtml {
    return this.sanitizer.sanitize(1, html) || '';
  }

  /**
   * Convert markdown-like syntax to HTML
   * Simple implementation for common patterns
   */
  private markdownToHtml(text: string): string {
    let html = text;
    
    // Bold: **text** or __text__
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');
    
    // Italic: *text* or _text_
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
    html = html.replace(/_(.*?)_/g, '<em>$1</em>');
    
    // Code: `text`
    html = html.replace(/`(.*?)`/g, '<code>$1</code>');
    
    // Lists: - item or * item
    html = html.replace(/^[\-\*]\s+(.*)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');
    
    // Line breaks
    html = html.replace(/\n/g, '<br>');
    
    return html;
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

