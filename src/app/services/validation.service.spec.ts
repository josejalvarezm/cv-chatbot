import { TestBed } from '@angular/core/testing';
import { ValidationService } from './validation.service';
import { VALIDATION_CONFIG, ValidationConfig } from '../config/validation.config';

describe('ValidationService', () => {
  let service: ValidationService;

  const testConfig: ValidationConfig = {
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

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ValidationService,
        { provide: VALIDATION_CONFIG, useValue: testConfig }
      ]
    });
    service = TestBed.inject(ValidationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('validateQuestion', () => {
    it('should reject empty questions', () => {
      const result = service.validateQuestion('', false, 0, 0);
      expect(result.isValid).toBeFalse();
      expect(result.error).toContain('enter a question');
    });

    it('should reject questions while loading', () => {
      const result = service.validateQuestion('Valid question here', true, 0, 0);
      expect(result.isValid).toBeFalse();
      expect(result.error).toContain('wait');
    });

    it('should reject questions below minimum length', () => {
      const result = service.validateQuestion('short', false, 0, 0);
      expect(result.isValid).toBeFalse();
      expect(result.error).toContain('at least 10 characters');
    });

    it('should reject questions exceeding maximum length', () => {
      const longQuestion = 'a'.repeat(201);
      const result = service.validateQuestion(longQuestion, false, 0, 0);
      expect(result.isValid).toBeFalse();
      expect(result.error).toContain('too long');
    });

    it('should reject when session limit reached', () => {
      const result = service.validateQuestion('Valid question here', false, 20, 0);
      expect(result.isValid).toBeFalse();
      expect(result.error).toContain('Session limit');
    });

    it('should enforce rate limiting', () => {
      const now = Date.now();
      const result = service.validateQuestion('Valid question here', false, 0, now - 500);
      expect(result.isValid).toBeFalse();
      expect(result.isRateLimited).toBeTrue();
      expect(result.remainingSeconds).toBeDefined();
    });

    it('should accept valid questions', () => {
      const result = service.validateQuestion('This is a valid question', false, 0, 0);
      expect(result.isValid).toBeTrue();
      expect(result.error).toBeUndefined();
    });

    it('should accept questions after cooldown period', () => {
      const now = Date.now();
      const result = service.validateQuestion('Valid question here', false, 0, now - 3000);
      expect(result.isValid).toBeTrue();
    });
  });

  describe('validateLength', () => {
    it('should accept questions at minimum length', () => {
      const result = service.validateLength('a'.repeat(10));
      expect(result.isValid).toBeTrue();
    });

    it('should accept questions at maximum length', () => {
      const result = service.validateLength('a'.repeat(200));
      expect(result.isValid).toBeTrue();
    });
  });

  describe('canSend', () => {
    it('should return true for valid inputs', () => {
      expect(service.canSend('Valid question here', false, 0, 0)).toBeTrue();
    });

    it('should return false for invalid inputs', () => {
      expect(service.canSend('short', false, 0, 0)).toBeFalse();
    });
  });
});
