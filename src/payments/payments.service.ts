import { Injectable } from '@nestjs/common';
import { PaymentMethod } from '@prisma/client';
import { PaymentProvider } from './payment-provider.interface';
import { CodProvider } from './providers/cod.provider';
import { BankTransferProvider } from './providers/bank-transfer.provider';

@Injectable()
export class PaymentsService {
  private readonly providers: Map<PaymentMethod, PaymentProvider>;

  constructor(
    codProvider: CodProvider,
    bankTransferProvider: BankTransferProvider,
  ) {
    this.providers = new Map<PaymentMethod, PaymentProvider>([
      [codProvider.method, codProvider],
      [bankTransferProvider.method, bankTransferProvider],
    ]);
  }

  getProvider(method: PaymentMethod): PaymentProvider {
    const provider = this.providers.get(method);
    if (!provider) {
      throw new Error(`No payment provider registered for method: ${method}`);
    }
    return provider;
  }
}
