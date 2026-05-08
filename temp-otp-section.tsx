{/* OTP Section */}
{useOtpLogin && (
  <div className="space-y-4">
    {!otpSent ? (
      <Button
        onClick={handleSendOtp}
        disabled={!formData.emailOrPhone.trim() || loadingOtp}
        className={`w-full py-3 rounded-md font-medium text-sm h-11 transition-colors duration-200 ${
          formData.emailOrPhone.trim() && !loadingOtp
            ? 'bg-[#0096FF] text-white hover:bg-blue-600'
            : 'bg-gray-200 text-gray-500 cursor-not-allowed'
        }`}
      >
        {loadingOtp ? 'Sending...' : 'Generate OTP'}
      </Button>
    ) : (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-gray-700">
            OTP Verification <span className="text-red-500">*</span>
          </label>
          <p className="text-xs text-gray-500">
            Enter the 6-digit code sent to {formData.emailOrPhone || 'your email/mobile'}
          </p>
          <div className="space-y-3">
            <div className="text-xs text-gray-600">Enter Code</div>
            <div className="flex gap-2 justify-between">
              {formData.otp.map((digit, i) => (
                <Input
                  key={i}
                  ref={(el) => {
                    if (el) otpRefs.current[i] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(e.target.value, i)}
                  onKeyDown={(e) => handleOtpKeyDown(e, i)}
                  className="flex-1 h-12 text-center text-lg border-gray-300 rounded-md focus:ring-1 focus:ring-blue-500 focus:border-blue-500 px-0 py-0 font-medium"
                />
              ))}
            </div>
            {validationErrors.otp && (
              <div className="flex items-center mt-1">
                <X className="h-4 w-4 text-red-500 mr-2" />
                <span className="text-sm text-red-500">{validationErrors.otp}</span>
              </div>
            )}
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">Code Expires in 00:16</span>
              <button 
                type="button"
                className="text-[#0096FF] hover:underline flex items-center gap-1"
                onClick={handleSendOtp}
                disabled={loadingOtp}
              >
                <RefreshCcw className="h-3 w-3" />
                {loadingOtp ? 'Sending...' : 'Resend Code'}
              </button>
            </div>
          </div>
        </div>

        <Button
          onClick={handleVerifyLogin}
          disabled={!formData.otp.every(digit => digit !== "") || loadingOtp}
          className={`w-full py-3 rounded-md font-medium text-sm h-11 transition-colors duration-200 ${
            formData.otp.every(digit => digit !== "")
              ? 'bg-[#0096FF] text-white hover:bg-blue-600'
              : 'bg-gray-200 text-gray-500 cursor-not-allowed'
          }`}
        >
          {loadingOtp ? 'Verifying...' : 'Verify OTP'}
        </Button>
      </div>
    )}
  </div>
)}