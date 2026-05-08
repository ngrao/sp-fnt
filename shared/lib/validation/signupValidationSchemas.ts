import { z } from "zod";

export const userDetailsSchema = z.object({
    userName: z.string().min(2, "Username is required").nonempty("Username is required"),
    email: z.string().email("Invalid email address").nonempty("Email is required"),
    mobile: z
        .string()
        .regex(/^(04\d{8}|614\d{8})$/, "Enter a valid Australian mobile number")
        .nonempty("Mobile number is required"),
    password: z.string().min(8, "Password must be at least 8 characters")
        .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
        .regex(/[0-9]/, "Password must contain at least one number")
        .regex(/[!@#$%^&*(),.?":{}|<>]/, "Password must contain at least one special character"),
    otp: z.array(z.string().length(1)).length(6),
    otpMethod: z.enum(["email", "sms"]),
});

export const companyDetailsSchema = z.object({
    companyName: z.string().optional(),
    abn: z.string().optional(),
    primaryContact: z.string().min(2, "Primary contact is required"),
    contactEmail: z.string().email("Invalid email address"),
    phone: z.string().regex(/^\d{10,15}$/, "Enter a valid phone number"),
    billingContact: z.string().min(2, "Billing contact is required"),
});

export const planDetailsSchema = z.object({
    plan: z.enum(["free", "basic", "pro"])
        .refine(val => val !== undefined, {
            message: "Select a plan"
        }),
});

export const paymentDetailsSchema = z.object({
    paymentMethod: z.enum(["credit", "paypal", "bank"])
        .refine(val => val !== undefined, {
            message: "Select a payment method"
        }),
    cardholder: z.string().min(2, "Cardholder name is required"),
    cardNumber: z
        .string()
        .regex(/^\d{16}$/, "Card number must be 16 digits")
        .optional(),
    expiry: z
        .string()
        .regex(/^(0[1-9]|1[0-2])\/?([0-9]{2})$/, "Invalid expiry date")
        .optional(),
    cvc: z.string().regex(/^\d{3,4}$/, "Invalid CVC").optional(),
});

export const signupSchema = userDetailsSchema
    .merge(companyDetailsSchema)
    .merge(planDetailsSchema)
    .merge(paymentDetailsSchema);

export type UserDetails = z.infer<typeof userDetailsSchema>;
export type CompanyDetails = z.infer<typeof companyDetailsSchema>;
export type PlanDetails = z.infer<typeof planDetailsSchema>;
export type PaymentDetails = z.infer<typeof paymentDetailsSchema>;
export type SignupFormData = z.infer<typeof signupSchema>;
