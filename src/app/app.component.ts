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
  private tokenRefreshPromise: Promise<string> | null = null;

  // Rate limiting and validation
  private lastSendTime = 0;
  private readonly SEND_COOLDOWN_MS = 2000; // 2 seconds between requests
  questionCount = 0; // Public so template can access
  private readonly MAX_QUESTIONS_PER_SESSION = 20;
  private readonly MIN_QUESTION_LENGTH = 3;
  private readonly MAX_QUESTION_LENGTH = 500;
  
  validationError = '';
  rateLimitMessage = '';

  constructor(public chatService: ChatService) {
    // Listen for token refresh messages from parent
    window.addEventListener('message', (e) => {
      if (e.data?.type === 'tokenRefresh') {
        if (e.data.token) {
          console.log('Received fresh Turnstile token from parent');
          this.turnstileToken = e.data.token;
          this.chatService.setTurnstileToken(e.data.token);
        } else if (e.data.error) {
          console.error('Token refresh error:', e.data.error);
        }
      }
    });
  }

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
    
    // Clear previous validation errors
    this.validationError = '';
    this.rateLimitMessage = '';
    
    // Validation checks
    if (!question) {
      return;
    }
    
    if (this.isLoading) {
      this.validationError = 'Please wait for the current response to complete.';
      return;
    }
    
    // Check minimum length
    if (question.length < this.MIN_QUESTION_LENGTH) {
      this.validationError = `Question must be at least ${this.MIN_QUESTION_LENGTH} characters.`;
      return;
    }
    
    // Check maximum length
    if (question.length > this.MAX_QUESTION_LENGTH) {
      this.validationError = `Question is too long (max ${this.MAX_QUESTION_LENGTH} characters). Current: ${question.length}`;
      return;
    }
    
    // Check session limit
    if (this.questionCount >= this.MAX_QUESTIONS_PER_SESSION) {
      this.validationError = `Session limit reached (${this.MAX_QUESTIONS_PER_SESSION} questions). Please refresh the page to start a new session.`;
      this.chatService.addErrorMessage(`You've reached the session limit of ${this.MAX_QUESTIONS_PER_SESSION} questions. Please refresh to continue.`);
      setTimeout(() => this.postHeightToParent(), 100);
      return;
    }
    
    // Check rate limiting (cooldown between requests)
    const now = Date.now();
    const timeSinceLastSend = now - this.lastSendTime;
    if (this.lastSendTime > 0 && timeSinceLastSend < this.SEND_COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((this.SEND_COOLDOWN_MS - timeSinceLastSend) / 1000);
      this.rateLimitMessage = `Please wait ${remainingSeconds}s before sending another message.`;
      return;
    }

    // All validations passed - proceed with sending
    this.isLoading = true;
    const questionToSend = question; // Save question before clearing input
    this.currentQuestion = '';
    this.lastSendTime = now;
    this.questionCount++;

    // Request fresh token from parent IMMEDIATELY before sending message
    this.requestFreshToken().then(() => {
      // Send the question immediately after receiving fresh token
      this.chatService.sendMessage(questionToSend).subscribe({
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
    }).catch((err) => {
      this.isLoading = false;
      console.error('Token refresh failed:', err);
      this.chatService.addErrorMessage('Failed to refresh security token. Please reload the page.');
      setTimeout(() => this.postHeightToParent(), 100);
    });
  }

  // Getter for send button state
  get canSend(): boolean {
    const question = this.currentQuestion.trim();
    if (!question || this.isLoading) return false;
    if (question.length < this.MIN_QUESTION_LENGTH) return false;
    if (question.length > this.MAX_QUESTION_LENGTH) return false;
    if (this.questionCount >= this.MAX_QUESTIONS_PER_SESSION) return false;
    
    // Check cooldown
    const now = Date.now();
    const timeSinceLastSend = now - this.lastSendTime;
    if (this.lastSendTime > 0 && timeSinceLastSend < this.SEND_COOLDOWN_MS) return false;
    
    return true;
  }

  // Character count helper
  get characterCount(): number {
    return this.currentQuestion.length;
  }

  // Session progress helper
  get questionsRemaining(): number {
    return Math.max(0, this.MAX_QUESTIONS_PER_SESSION - this.questionCount);
  }

  private requestFreshToken(): Promise<string> {
    return new Promise((resolve, reject) => {
      // Request fresh token from parent
      console.log('Requesting fresh Turnstile token from parent');
      window.parent.postMessage({ type: 'requestToken' }, '*');
      
      // Set timeout for token response (15 seconds - Turnstile can take 10+ seconds)
      const timeout = setTimeout(() => {
        window.removeEventListener('message', listener);
        reject(new Error('Token refresh timeout - please try again'));
      }, 15000);
      
      // Listen for token response (one-time listener)
      const listener = (e: MessageEvent) => {
        if (e.data?.type === 'tokenRefresh') {
          clearTimeout(timeout);
          window.removeEventListener('message', listener);
          
          if (e.data.token) {
            this.turnstileToken = e.data.token;
            this.chatService.setTurnstileToken(e.data.token);
            resolve(e.data.token);
          } else {
            reject(new Error(e.data.error || 'Token refresh failed'));
          }
        }
      };
      
      window.addEventListener('message', listener);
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

