import React, { useState, useEffect } from 'react';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { Button } from '@/shared/ui/button';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import {
    validatePasswordStrength,
    getPasswordRequirements,
    ValidationResult
} from '@/shared/lib/validation/validationMessages';

export interface FormPasswordProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
    label?: string;
    error?: string;
    helperText?: string;
    required?: boolean;
    showToggle?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    containerClassName?: string;
    labelClassName?: string;
    inputClassName?: string;
    showStrengthIndicator?: boolean;
    showRequirements?: boolean;
    onValidationChange?: (validation: ValidationResult) => void;
}

export const FormPassword = React.forwardRef<HTMLInputElement, FormPasswordProps>(
    ({
        label,
        error,
        helperText,
        required,
        showToggle = true,
        leftIcon,
        rightIcon,
        containerClassName,
        labelClassName,
        inputClassName,
        className,
        showStrengthIndicator = false,
        showRequirements = false,
        onValidationChange,
        id,
        value,
        onChange,
        ...props
    }, ref) => {
        const [showPassword, setShowPassword] = useState(false);
        const [passwordValue, setPasswordValue] = useState(value as string || '');
        const [validation, setValidation] = useState<ValidationResult | null>(null);
        const inputId = id || `password-${Math.random().toString(36).substr(2, 9)}`;

        useEffect(() => {
            if (showStrengthIndicator && passwordValue) {
                const validationResult = validatePasswordStrength(passwordValue);
                setValidation(validationResult);
                onValidationChange?.(validationResult);
            } else {
                setValidation(null);
            }
        }, [passwordValue, showStrengthIndicator]);

        const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
            const newValue = e.target.value;
            setPasswordValue(newValue);
            onChange?.(e);
        };

        const requirements = showRequirements ? getPasswordRequirements(passwordValue) : [];

        return (
            <div className={cn("form-container", containerClassName)}>
                {label && (
                    <label
                        htmlFor={inputId}
                        className={cn(
                            "form-label",
                            required && "form-label-required",
                            labelClassName
                        )}
                    >
                        {label}
                    </label>
                )}
                <div className="form-input-container">
                    {leftIcon && (
                        <div className="form-icon-left">
                            {leftIcon}
                        </div>
                    )}
                    <Input
                        ref={ref}
                        id={inputId}
                        type={showPassword ? 'text' : 'password'}
                        value={passwordValue}
                        onChange={handleInputChange}
                        className={cn(
                            "form-input",
                            error && "form-input-error",
                            leftIcon && "form-input-with-icon",
                            (showToggle || rightIcon) && "form-input-with-right-icon",
                            inputClassName,
                            className
                        )}
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                        {...props}
                    />
                    <div className="form-icon-right">
                        {rightIcon && !showToggle && (
                            <div>
                                {rightIcon}
                            </div>
                        )}
                        {showToggle && (
                            <button
                                type="button"
                                className="cursor-pointer"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        )}
                    </div>
                </div>

                {/* Password Strength Indicator */}
                {showStrengthIndicator && validation && passwordValue && (
                    <div className={validation.cssClass}>
                        {validation.message}
                    </div>
                )}

                {/* Password Requirements */}
                {showRequirements && requirements.length > 0 && (
                    <div className="mt-2">
                        <p className="form-validation-text mb-1">Password must contain:</p>
                        <ul className="space-y-1">
                            {requirements.map((req, index) => (
                                <li key={index} className={cn("flex items-center text-xs", req.cssClass)}>
                                    <span className={cn(
                                        "mr-2 text-xs",
                                        req.met ? "text-green-500" : "text-red-500"
                                    )}>
                                        {req.met ? "✓" : "×"}
                                    </span>
                                    {req.text}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {error && (
                    <p id={`${inputId}-error`} className="form-validation-error">
                        {error}
                    </p>
                )}
                {helperText && !error && (
                    <p id={`${inputId}-helper`} className="form-validation-text">
                        {helperText}
                    </p>
                )}
            </div>
        );
    }
);

FormPassword.displayName = 'FormPassword';
