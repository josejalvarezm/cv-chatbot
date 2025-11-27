import { InjectionToken } from '@angular/core';

/**
 * Configuration for input validation rules
 */
export interface ValidationConfig {
  question: {
    minLength: number;
    maxLength: number;
  };
  session: {
    maxQuestions: number;
    sendCooldownMs: number;
    tokenExpiryBufferMs: number;
  };
}

export const VALIDATION_CONFIG = new InjectionToken<ValidationConfig>('VALIDATION_CONFIG');

export const DEFAULT_VALIDATION_CONFIG: ValidationConfig = {
  question: {
    minLength: 10,
    maxLength: 200
  },
  session: {
    maxQuestions: 20,
    sendCooldownMs: 2000,
    tokenExpiryBufferMs: 60000
  }
};
