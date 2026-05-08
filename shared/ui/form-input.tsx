import React from 'react';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { cn } from '@/shared/lib/utils';

export interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    required?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
    containerClassName?: string;
    labelClassName?: string;
    inputClassName?: string;
}

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(
    ({
        label,
        error,
        helperText,
        required,
        leftIcon,
        rightIcon,
        containerClassName,
        labelClassName,
        inputClassName,
        className,
        id,
        ...props
    }, ref) => {
        const inputId = id || `input-${Math.random().toString(36).substr(2, 9)}`;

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
                        className={cn(
                            "form-input",
                            leftIcon && "form-input-with-icon",
                            rightIcon && "form-input-with-right-icon",
                            error && "form-input-error",
                            inputClassName,
                            className
                        )}
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                        {...props}
                    />
                    {rightIcon && (
                        <div className="form-icon-right">
                            {rightIcon}
                        </div>
                    )}
                </div>
                {error && (
                    <p id={`${inputId}-error`} className="form-error">
                        {error}
                    </p>
                )}
                {helperText && !error && (
                    <p id={`${inputId}-helper`} className="form-description">
                        {helperText}
                    </p>
                )}
            </div>
        );
    }
);

FormInput.displayName = 'FormInput';
