import { Injectable } from '@angular/core';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Configuration constants for message validation rules
 */
export class ValidationConfig {
  /** Minimum characters required for a meaningful question */
  static readonly MESSAGE_MIN_LENGTH = 10;
  
  /** Maximum characters to fit within AI context window */
  static readonly MESSAGE_MAX_LENGTH = 200;
  
  /** Maximum questions allowed per session (fair use policy) */
  static readonly SESSION_QUESTION_LIMIT = 20;
}

/**
 * Validates user input messages for length and session limits.
 * Ensures questions meet quality and fair-use requirements.
 */
@Injectable({
  providedIn: 'root'
})
export class MessageValidatorService {
  /**
   * Validate a message against all validation rules
   * @param message - User's question text
   * @param questionCount - Number of questions already asked in session
   * @returns Validation result with error message if invalid
   */
  validateMessage(message: string, questionCount: number): ValidationResult {
    const trimmed = message.trim();

    // Check if message is empty
    if (!trimmed) {
      return { valid: true }; // Empty messages are silently ignored
    }

    // Check minimum length
    if (trimmed.length < ValidationConfig.MESSAGE_MIN_LENGTH) {
      return {
        valid: false,
        error: `Question must be at least ${ValidationConfig.MESSAGE_MIN_LENGTH} characters.`
      };
    }

    // Check maximum length
    if (trimmed.length > ValidationConfig.MESSAGE_MAX_LENGTH) {
      return {
        valid: false,
        error: `Question is too long (max ${ValidationConfig.MESSAGE_MAX_LENGTH} characters). Current: ${trimmed.length}`
      };
    }

    // Check session limit
    if (questionCount >= ValidationConfig.SESSION_QUESTION_LIMIT) {
      return {
        valid: false,
        error: `Session limit reached (${ValidationConfig.SESSION_QUESTION_LIMIT} questions). Please refresh the page to start a new session.`
      };
    }

    return { valid: true };
  }

  /**
   * Get remaining questions allowed in current session
   */
  getRemainingQuestions(questionCount: number): number {
    return Math.max(0, ValidationConfig.SESSION_QUESTION_LIMIT - questionCount);
  }
}
