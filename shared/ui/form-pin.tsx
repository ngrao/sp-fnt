import React from 'react';
import { Input } from '@/shared/ui/input';
import { cn } from '@/shared/lib/utils';

export interface FormPinProps {
    label?: string;
    description?: string;
    required?: boolean;
    length?: number;
    value: string[];
    onChange: (value: string, index: number) => void;
    onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>, index: number) => void;
    error?: string;
    disabled?: boolean;
    className?: string;
    containerClassName?: string;
}

export interface FormPinRef {
    getInputRef: (index: number) => HTMLInputElement | null;
}

export const FormPin = React.forwardRef<FormPinRef, FormPinProps>(
    ({
        label,
        description,
        required = false,
        length = 4,
        value = [],
        onChange,
        onKeyDown,
        error,
        disabled = false,
        className,
        containerClassName,
        ...props
    }, ref) => {
        const inputRefs = React.useRef<HTMLInputElement[]>([]);
        const [visibleIndex, setVisibleIndex] = React.useState<number | null>(null);
        const maskTimerRef = React.useRef<NodeJS.Timeout | null>(null);

        const handleChange = (inputValue: string, index: number) => {
            if (!/^[0-9]?$/.test(inputValue)) return;

            onChange(inputValue, index);

            // Show the digit briefly, then mask it
            if (inputValue) {
                if (maskTimerRef.current) clearTimeout(maskTimerRef.current);
                setVisibleIndex(index);
                maskTimerRef.current = setTimeout(() => {
                    setVisibleIndex(null);
                }, 500);
            }

            // Auto-focus next input
            if (inputValue && index < length - 1) {
                inputRefs.current[index + 1]?.focus();
            }
        };

        const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
            if (e.key === "Backspace" && !value[index] && index > 0) {
                inputRefs.current[index - 1]?.focus();
            }

            if (onKeyDown) {
                onKeyDown(e, index);
            }
        };

        // Method to get input ref for external access
        const getInputRef = (index: number) => inputRefs.current[index] || null;

        // Expose getInputRef method
        React.useImperativeHandle(ref, () => ({
            getInputRef
        }));

        return (
            <div className={cn("form-container", containerClassName)}>
                {label && (
                    <label className={cn("form-label", required && "form-label-required")}>
                        {label}
                    </label>
                )}
                {description && (
                    <p className="form-description">{description}</p>
                )}
                <div className="form-pin-container">
                    {Array(length).fill('').map((_, index) => (
                        <input
                            key={index}
                            ref={(el: HTMLInputElement | null) => {
                                if (el) inputRefs.current[index] = el;
                            }}
                            type={visibleIndex === index ? "text" : "password"}
                            inputMode="numeric"
                            maxLength={1}
                            value={value[index] || ''}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                                handleChange(e.target.value, index)
                            }
                            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) =>
                                handleKeyDown(e, index)
                            }
                            disabled={disabled}
                            className={cn(
                                "form-pin-input",
                                error && "form-pin-input-error",
                                className
                            )}
                            {...props}
                        />
                    ))}
                </div>
                {error && (
                    <p className="form-error">{error}</p>
                )}
            </div>
        );
    }
);

FormPin.displayName = 'FormPin';
