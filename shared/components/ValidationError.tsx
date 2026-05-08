import React from 'react';

interface ValidationErrorProps {
  message: string;
  className?: string;
}

/**
 * ValidationError Component
 * 
 * Provides consistent error styling across the entire SamePage project.
 * This component displays validation errors with a red circular icon containing 
 * an exclamation mark and red error text, matching the design shown in the mockups.
 * 
 * Usage:
 * ```tsx
 * {validationErrors.fieldName && (
 *   <ValidationError message={validationErrors.fieldName} />
 * )}
 * ```
 * 
 * Design Pattern:
 * - Red circle with white exclamation mark (!)
 * - Red text for the error message
 * - Consistent spacing and typography
 * - Used in: login, signup, reset password, and other forms
 * 
 * @param message - The error message to display
 * @param className - Optional additional CSS classes
 */
export const ValidationError: React.FC<ValidationErrorProps> = ({ 
  message, 
  className = "" 
}) => {
  return (
    <div className={`flex items-center mt-1 ${className}`}>
      <div className="w-4 h-4 bg-red-500 flex items-center justify-center mr-2 flex-shrink-0">
        <span className="text-white text-xs font-bold">!</span>
      </div>
      <p className="text-xs text-red-500">{message}</p>
    </div>
  );
};