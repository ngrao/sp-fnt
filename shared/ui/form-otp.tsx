import React, { useRef, useImperativeHandle, forwardRef, useState, useCallback } from 'react';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import { cn } from '@/shared/lib/utils';
import { X } from 'lucide-react';

export interface FormOtpProps {
    label?: string;
    description?: string;
    error?: string;
    helperText?: string;
    required?: boolean;
    length?: number;
    value: string[];
    onChange: (value: string, index: number) => void;
    onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>, index: number) => void;
    containerClassName?: string;
    labelClassName?: string;
    inputClassName?: string;
    disabled?: boolean;
}

export interface FormOtpRef {
    focus: (index: number) => void;
    getInputRef: (index: number) => HTMLInputElement | null;
}

export const FormOtp = forwardRef<FormOtpRef, FormOtpProps>(
    ({
        label,
        description,
        error,
        helperText,
        required,
        length = 6,
        value,
        onChange,
        onKeyDown,
        containerClassName,
        labelClassName,
        inputClassName,
        disabled = false,
    }, ref) => {
        const inputRefs = useRef<HTMLInputElement[]>([]);
        const componentId = `otp-${Math.random().toString(36).substr(2, 9)}`;
        const [visibleIndex, setVisibleIndex] = useState<number | null>(null);
        const maskTimerRef = useRef<NodeJS.Timeout | null>(null);

        const handleChange = useCallback((val: string, index: number) => {
            onChange(val, index);
            if (val) {
                // Show the digit briefly, then mask it
                if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                setVisibleIndex(index);
                maskTimerRef.current = setTimeout(() => {
                    setVisibleIndex(null);
                }, 500);
            }
        }, [onChange]);

        useImperativeHandle(ref, () => ({
            focus: (index: number) => {
                inputRefs.current[index]?.focus();
            },
            getInputRef: (index: number) => inputRefs.current[index] || null,
        }));

        return (
            <div className={cn("form-container", containerClassName)}>
                {label && (
                    <label
                        className={cn(
                            "form-label",
                            required && "form-label-required",
                            labelClassName
                        )}
                    >
                        {label}
                    </label>
                )}

                {description && (
                    <p className="form-description">
                        {description}
                    </p>
                )}

                <div className="form-otp-container">
                    {Array.from({ length }, (_, i) => (
                        <input
                            key={i}
                            ref={(el) => {
                                if (el) inputRefs.current[i] = el;
                            }}
                            type={visibleIndex === i ? "text" : "password"}
                            inputMode="numeric"
                            maxLength={1}
                            value={value[i] || ''}
                            onChange={(e) => handleChange(e.target.value, i)}
                            onKeyDown={(e) => onKeyDown?.(e, i)}
                            disabled={disabled}
                            className={cn(
                                "form-otp-input",
                                error && "form-otp-input-error",
                                inputClassName
                            )}
                            aria-invalid={error ? 'true' : 'false'}
                            aria-describedby={error ? `${componentId}-error` : helperText ? `${componentId}-helper` : undefined}
                        />
                    ))}
                </div>

                {error && (
                    <div className="form-error-container" id={`${componentId}-error`}>
                        <X className="form-error-icon" />
                        <span className="form-error-text">{error}</span>
                    </div>
                )}

                {helperText && !error && (
                    <p id={`${componentId}-helper`} className="form-description">
                        {helperText}
                    </p>
                )}
            </div>
        );
    }
);

FormOtp.displayName = 'FormOtp';
