import React from "react";
import { steps } from "./steps";

interface StepperProps {
  currentStep: number;
}

const Stepper: React.FC<StepperProps> = ({ currentStep }) => {
  return (
    <div className="flex justify-between mb-8 mt-8">
      {steps.map((label, idx) => (
        <div key={label} className="flex-1 flex flex-col items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white mb-2 ${
              idx <= currentStep ? "bg-[#11344D]" : "bg-gray-300"
            }`}
          >
            {idx + 1}
          </div>
          <span className={`text-xs ${idx <= currentStep ? "text-[#11344D]" : "text-gray-400"}`}>{label}</span>
          {idx < steps.length - 1 && (
            <div className="w-full h-1 bg-gray-200 mt-2 mb-2">
              <div
                className={`h-1 ${idx < currentStep ? "bg-[#11344D]" : "bg-gray-200"}`}
                style={{ width: "100%" }}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default Stepper;
