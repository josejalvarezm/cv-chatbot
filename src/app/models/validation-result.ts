/**
 * Result of a validation operation
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
  isRateLimited?: boolean;
  remainingSeconds?: number;
}
