import { Injectable } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { PaymentProvider } from '../payment-provider.interface';

@Injectable()
export class CodProvider implements PaymentProvider {
  readonly method = PaymentMethod.cod;

  requiresProofAtCheckout(): boolean {
    return false;
  }

  validateCheckoutInput(): void {
    // No payment fields required — buyer pays the courier on delivery.
  }

  requiresManualConfirmation(): boolean {
    return false;
  }
}
