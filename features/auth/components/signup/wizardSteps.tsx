import React from 'react';

export const steps = [
  'Account Details',
  'Company Details',
  'Plan Details',
  'Payment Details',
  'Review & Create',
  'Congratulations!',
];

export function WizardStepper({ step }: { step: number }) {
  return (
    <div className="flex justify-center items-center space-x-4 py-6">
      {steps.map((label, idx) => (
        <React.Fragment key={label}>
          <div className="flex flex-col items-center">
            <div 
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                step === idx + 1 
                  ? 'bg-blue-600 text-white' 
                  : idx + 1 < step 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-400'
              }`}
            >
              {idx + 1}
            </div>
            <span 
              className={`mt-2 text-xs font-medium ${
                step === idx + 1 
                  ? 'text-blue-600' 
                  : idx + 1 < step 
                    ? 'text-blue-600' 
                    : 'text-gray-400'
              }`}
            >
              {label}
            </span>
          </div>
          {idx < steps.length - 1 && (
            <div 
              className={`w-16 h-0.5 mt-4 ${
                idx + 1 < step 
                  ? 'bg-blue-600' 
                  : 'bg-gray-200'
              }`} 
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
