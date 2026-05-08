import React from 'react';
import { Button } from '@/shared/ui/button';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';

export interface FormButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    loading?: boolean;
    loadingText?: string;
    fullWidth?: boolean;
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

export const FormButton = React.forwardRef<HTMLButtonElement, FormButtonProps>(
    ({
        children,
        loading = false,
        loadingText,
        fullWidth = false,
        variant = 'default',
        size = 'default',
        leftIcon,
        rightIcon,
        className,
        disabled,
        ...props
    }, ref) => {
        const isDisabled = disabled || loading;

        const variantClass = variant === 'default' ? 'form-button-primary' :
            variant === 'outline' ? 'form-button-outline' :
                variant === 'ghost' ? 'form-button-ghost' :
                    variant === 'destructive' ? 'form-button-secondary' :
                        'form-button-secondary';

        return (
            <button
                ref={ref}
                className={cn(
                    variantClass,
                    fullWidth && "w-full",
                    loading && "form-button-loading",
                    className
                )}
                disabled={isDisabled}
                {...props}
            >
                {loading ? (
                    <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        {loadingText || children}
                    </>
                ) : (
                    <>
                        {leftIcon && <span className="mr-2">{leftIcon}</span>}
                        {children}
                        {rightIcon && <span className="ml-2">{rightIcon}</span>}
                    </>
                )}
            </button>
        );
    }
);

FormButton.displayName = 'FormButton';
