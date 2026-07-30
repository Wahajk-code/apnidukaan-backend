import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import {
  CheckoutPaymentInput,
  PaymentProvider,
} from '../payment-provider.interface';

@Injectable()
export class BankTransferProvider implements PaymentProvider {
  readonly method = PaymentMethod.bank_transfer;

  requiresProofAtCheckout(): boolean {
    return false; // buyer may upload the screenshot right after placing the order
  }

  validateCheckoutInput(input: CheckoutPaymentInput): void {
    if (
      input.paymentProofUrl !== undefined &&
      typeof input.paymentProofUrl !== 'string'
    ) {
      throw new BadRequestException('paymentProofUrl must be a string URL');
    }
  }

  requiresManualConfirmation(): boolean {
    return true; // seller must mark payment received in their dashboard
  }
}
