import React from 'react';
import { Label } from '@/shared/ui/label';
import { cn } from '@/shared/lib/utils';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
}

export interface FormSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    helperText?: string;
    required?: boolean;
    placeholder?: string;
    options: SelectOption[];
    containerClassName?: string;
    labelClassName?: string;
    selectClassName?: string;
}

export const FormSelect = React.forwardRef<HTMLSelectElement, FormSelectProps>(
    ({
        label,
        error,
        helperText,
        required,
        placeholder,
        options,
        containerClassName,
        labelClassName,
        selectClassName,
        className,
        id,
        ...props
    }, ref) => {
        const selectId = id || `select-${Math.random().toString(36).substr(2, 9)}`;

        return (
            <div className={cn("form-container", containerClassName)}>
                {label && (
                    <label
                        htmlFor={selectId}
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
                    <select
                        ref={ref}
                        id={selectId}
                        className={cn(
                            "form-select",
                            error && "form-input-error",
                            selectClassName,
                            className
                        )}
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
                        {...props}
                    >
                        {placeholder && (
                            <option value="" disabled>
                                {placeholder}
                            </option>
                        )}
                        {options.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                                disabled={option.disabled}
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <ChevronDown className="form-select-icon h-4 w-4" />
                </div>
                {error && (
                    <p id={`${selectId}-error`} className="form-error">
                        {error}
                    </p>
                )}
                {helperText && !error && (
                    <p id={`${selectId}-helper`} className="form-description">
                        {helperText}
                    </p>
                )}
            </div>
        );
    }
);

FormSelect.displayName = 'FormSelect';
