// Export all form components for easy importing
export { FormInput } from './form-input';
export { FormPassword } from './form-password';
export { FormSelect } from './form-select';
export { FormButton } from './form-button';
export { FormOtp } from './form-otp';
export { FormPin } from './form-pin';

// Export types for TypeScript usage
export type { FormInputProps } from './form-input';
export type { FormPasswordProps } from './form-password';
export type { FormSelectProps, SelectOption } from './form-select';
export type { FormButtonProps } from './form-button';
export type { FormOtpProps, FormOtpRef } from './form-otp';
export type { FormPinProps, FormPinRef } from './form-pin';

// Common form validation helpers
export const formValidation = {
    email: (value: string) => {
        const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
        return emailRegex.test(value) ? null : 'Please enter a valid email address';
    },

    required: (value: string | number | boolean) => {
        if (typeof value === 'string') {
            return value.trim() ? null : 'This field is required';
        }
        return value ? null : 'This field is required';
    },

    minLength: (value: string, length: number) => {
        return value.length >= length ? null : `Must be at least ${length} characters`;
    },

    password: (value: string) => {
        if (value.length < 8) return 'Password must be at least 8 characters';
        if (!/(?=.*[a-z])/.test(value)) return 'Password must contain at least one lowercase letter';
        if (!/(?=.*[A-Z])/.test(value)) return 'Password must contain at least one uppercase letter';
        if (!/(?=.*\d)/.test(value)) return 'Password must contain at least one number';
        return null;
    },

    confirmPassword: (password: string, confirmPassword: string) => {
        return password === confirmPassword ? null : 'Passwords do not match';
    },

    emailOrMobile: (value: string) => {
        const emailRegex = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
        const mobileDigits = value.replace(/\D/g, '');
        const isValidMobile = (mobileDigits.length === 10 && mobileDigits.startsWith('04')) ||
            (mobileDigits.length === 11 && mobileDigits.startsWith('614'));

        return emailRegex.test(value) || isValidMobile ? null : 'Please enter a valid email or Australian mobile number';
    }
};
