import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { CodProvider } from './providers/cod.provider';
import { BankTransferProvider } from './providers/bank-transfer.provider';

@Module({
  providers: [PaymentsService, CodProvider, BankTransferProvider],
  exports: [PaymentsService],
})
export class PaymentsModule {}
