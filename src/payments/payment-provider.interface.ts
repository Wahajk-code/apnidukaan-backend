import { PaymentMethod } from '@prisma/client';

export interface CheckoutPaymentInput {
  paymentProofUrl?: string;
}

/**
 * Strategy interface so real gateways (Easypaisa/JazzCash) can slot in later
 * without touching order/checkout logic.
 */
export interface PaymentProvider {
  readonly method: PaymentMethod;

  /** Whether the buyer must supply proof (e.g. a screenshot) at checkout time. */
  requiresProofAtCheckout(): boolean;

  /** Throws if the checkout payload is missing something this provider requires. */
  validateCheckoutInput(input: CheckoutPaymentInput): void;

  /** Whether this order needs an explicit seller confirmation step before it's considered paid. */
  requiresManualConfirmation(): boolean;
}
