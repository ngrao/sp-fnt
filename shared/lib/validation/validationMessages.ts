/**
 * Global validation messages and utilities
 * Use these with the CSS classes defined in globals.css
 */

export interface ValidationResult {
    isValid: boolean;
    message: string;
    type: 'error' | 'success' | 'warning' | 'info';
    cssClass: string;
}

// Common validation messages
export const VALIDATION_MESSAGES = {
    // Required field
    REQUIRED: "This field is required",

    // Email validation
    EMAIL_INVALID: "Please enter a valid email address",
    EMAIL_REQUIRED: "Email address is required",

    // Password validation
    PASSWORD_REQUIRED: "Password is required",
    PASSWORD_MIN_LENGTH: "Password must be at least 8 characters long",
    PASSWORD_UPPERCASE: "Password must contain at least one uppercase letter",
    PASSWORD_LOWERCASE: "Password must contain at least one lowercase letter",
    PASSWORD_NUMBER: "Password must contain at least one number",
    PASSWORD_SPECIAL: "Password must contain at least one special character (@$!%*?&)",
    PASSWORD_MATCH: "Passwords do not match",
    PASSWORD_WEAK: "Password is too weak",
    PASSWORD_MEDIUM: "Password strength is medium",
    PASSWORD_STRONG: "Password is strong",

    // Phone validation
    PHONE_INVALID: "Please enter a valid phone number",
    PHONE_REQUIRED: "Phone number is required",

    // Name validation
    FIRST_NAME_REQUIRED: "First name is required",
    LAST_NAME_REQUIRED: "Last name is required",
    COMPANY_NAME_REQUIRED: "Company name is required",

    // General validation
    MIN_LENGTH: (min: number) => `Minimum ${min} characters required`,
    MAX_LENGTH: (max: number) => `Maximum ${max} characters allowed`,

    // Success messages
    VALIDATION_SUCCESS: "All fields are valid",
    PASSWORD_STRONG_SUCCESS: "Password meets all requirements",
} as const;

// Password strength validation
export const validatePasswordStrength = (password: string): ValidationResult => {
    if (password.length === 0) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.PASSWORD_REQUIRED,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    const requirements = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /\d/.test(password),
        special: /[@$!%*?&]/.test(password)
    };

    const metRequirements = Object.values(requirements).filter(Boolean).length;

    if (metRequirements < 3) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.PASSWORD_WEAK,
            type: 'error',
            cssClass: 'form-validation-error password-strength-weak'
        };
    } else if (metRequirements < 5) {
        return {
            isValid: true,
            message: VALIDATION_MESSAGES.PASSWORD_MEDIUM,
            type: 'warning',
            cssClass: 'form-validation-warning password-strength-medium'
        };
    } else {
        return {
            isValid: true,
            message: VALIDATION_MESSAGES.PASSWORD_STRONG,
            type: 'success',
            cssClass: 'form-validation-success password-strength-strong'
        };
    }
};

// Email validation
export const validateEmail = (email: string): ValidationResult => {
    if (!email) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.EMAIL_REQUIRED,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.EMAIL_INVALID,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    return {
        isValid: true,
        message: "Valid email address",
        type: 'success',
        cssClass: 'form-validation-success'
    };
};

// Phone validation
export const validatePhone = (phone: string): ValidationResult => {
    if (!phone) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.PHONE_REQUIRED,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    // Remove spaces, dashes, and parentheses for validation
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');

    // International phone number format without country code
    // Should be 6-15 digits, not starting with 0 (except for some countries)
    // Allow numbers starting with 0 for countries that use it domestically
    const internationalPhoneRegex = /^[0-9]{6,15}$/;

    if (!internationalPhoneRegex.test(cleanPhone)) {
        return {
            isValid: false,
            message: "Please enter a valid phone number (6-15 digits, without country code)",
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    return {
        isValid: true,
        message: "Valid phone number",
        type: 'success',
        cssClass: 'form-validation-success'
    };
};

// Required field validation
export const validateRequired = (value: string, fieldName?: string): ValidationResult => {
    if (!value || value.trim() === '') {
        return {
            isValid: false,
            message: fieldName ? `${fieldName} is required` : VALIDATION_MESSAGES.REQUIRED,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    return {
        isValid: true,
        message: "",
        type: 'success',
        cssClass: 'form-validation-success'
    };
};

// Password confirmation validation
export const validatePasswordMatch = (password: string, confirmPassword: string): ValidationResult => {
    if (!confirmPassword) {
        return {
            isValid: false,
            message: "Please confirm your password",
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    if (password !== confirmPassword) {
        return {
            isValid: false,
            message: VALIDATION_MESSAGES.PASSWORD_MATCH,
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    return {
        isValid: true,
        message: "Passwords match",
        type: 'success',
        cssClass: 'form-validation-success'
    };
};

// Generic length validation
export const validateLength = (
    value: string,
    min?: number,
    max?: number,
    fieldName?: string
): ValidationResult => {
    if (min && value.length < min) {
        return {
            isValid: false,
            message: fieldName
                ? `${fieldName} must be at least ${min} characters long`
                : VALIDATION_MESSAGES.MIN_LENGTH(min),
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    if (max && value.length > max) {
        return {
            isValid: false,
            message: fieldName
                ? `${fieldName} must be no more than ${max} characters long`
                : VALIDATION_MESSAGES.MAX_LENGTH(max),
            type: 'error',
            cssClass: 'form-validation-error'
        };
    }

    return {
        isValid: true,
        message: "",
        type: 'success',
        cssClass: 'form-validation-success'
    };
};

// Password requirements breakdown for display
export const getPasswordRequirements = (password: string) => {
    const requirements = [
        {
            text: "At least 8 characters long",
            met: password.length >= 8,
            cssClass: password.length >= 8 ? 'form-validation-success' : 'form-validation-error'
        },
        {
            text: "Contains uppercase letter (A-Z)",
            met: /[A-Z]/.test(password),
            cssClass: /[A-Z]/.test(password) ? 'form-validation-success' : 'form-validation-error'
        },
        {
            text: "Contains lowercase letter (a-z)",
            met: /[a-z]/.test(password),
            cssClass: /[a-z]/.test(password) ? 'form-validation-success' : 'form-validation-error'
        },
        {
            text: "Contains number (0-9)",
            met: /\d/.test(password),
            cssClass: /\d/.test(password) ? 'form-validation-success' : 'form-validation-error'
        },
        {
            text: "Contains special character (@$!%*?&)",
            met: /[@$!%*?&]/.test(password),
            cssClass: /[@$!%*?&]/.test(password) ? 'form-validation-success' : 'form-validation-error'
        }
    ];

    return requirements;
};

export default {
    VALIDATION_MESSAGES,
    validatePasswordStrength,
    validateEmail,
    validatePhone,
    validateRequired,
    validatePasswordMatch,
    validateLength,
    getPasswordRequirements
};
