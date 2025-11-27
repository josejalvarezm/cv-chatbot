import { Injectable, inject } from '@angular/core';
import { VALIDATION_CONFIG, ValidationConfig, DEFAULT_VALIDATION_CONFIG } from '../config/validation.config';
import { ValidationResult } from '../models/validation-result';

/**
 * Service responsible for validating user input
 * Follows Single Responsibility Principle - only handles validation logic
 */
@Injectable({
  providedIn: 'root'
})
export class ValidationService {
  private readonly config: ValidationConfig;

  constructor() {
    // Use inject() with optional flag - Angular 19 style
    const injectedConfig = inject(VALIDATION_CONFIG, { optional: true });
    this.config = injectedConfig ?? DEFAULT_VALIDATION_CONFIG;
  }

  /**
   * Validate a question before sending
   */
  validateQuestion(
    question: string,
    isLoading: boolean,
    questionCount: number,
    lastSendTime: number
  ): ValidationResult {
    const trimmedQuestion = question?.trim() ?? '';

    // Check if empty
    if (!trimmedQuestion) {
      return { isValid: false, error: 'Please enter a question.' };
    }

    // Check if still loading
    if (isLoading) {
      return { isValid: false, error: 'Please wait for the current response to complete.' };
    }

    // Validate length
    const lengthResult = this.validateLength(trimmedQuestion);
    if (!lengthResult.isValid) {
      return lengthResult;
    }

    // Validate session limit
    const sessionResult = this.validateSessionLimit(questionCount);
    if (!sessionResult.isValid) {
      return sessionResult;
    }

    // Validate rate limit
    const rateLimitResult = this.validateRateLimit(lastSendTime);
    if (!rateLimitResult.isValid) {
      return rateLimitResult;
    }

    return { isValid: true };
  }

  /**
   * Validate question length
   */
  validateLength(question: string): ValidationResult {
    const { minLength, maxLength } = this.config.question;

    if (question.length < minLength) {
      return {
        isValid: false,
        error: `Question must be at least ${minLength} characters.`
      };
    }

    if (question.length > maxLength) {
      return {
        isValid: false,
        error: `Question is too long (max ${maxLength} characters). Current: ${question.length}`
      };
    }

    return { isValid: true };
  }

  /**
   * Validate session question limit
   */
  validateSessionLimit(questionCount: number): ValidationResult {
    const { maxQuestions } = this.config.session;

    if (questionCount >= maxQuestions) {
      return {
        isValid: false,
        error: `Session limit reached (${maxQuestions} questions). Please refresh the page to start a new session.`
      };
    }

    return { isValid: true };
  }

  /**
   * Validate rate limiting (cooldown between requests)
   */
  validateRateLimit(lastSendTime: number): ValidationResult {
    if (lastSendTime === 0) {
      return { isValid: true };
    }

    const { sendCooldownMs } = this.config.session;
    const elapsed = Date.now() - lastSendTime;

    if (elapsed < sendCooldownMs) {
      const remainingSeconds = Math.ceil((sendCooldownMs - elapsed) / 1000);
      return {
        isValid: false,
        error: `Please wait ${remainingSeconds}s before sending another message.`,
        isRateLimited: true,
        remainingSeconds
      };
    }

    return { isValid: true };
  }

  /**
   * Check if user can currently send a message (for button state)
   */
  canSend(
    question: string,
    isLoading: boolean,
    questionCount: number,
    lastSendTime: number
  ): boolean {
    return this.validateQuestion(question, isLoading, questionCount, lastSendTime).isValid;
  }

  /**
   * Get configuration values (for display purposes)
   */
  getConfig(): ValidationConfig {
    return this.config;
  }
}
