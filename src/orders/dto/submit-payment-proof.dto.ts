import { IsUrl } from 'class-validator';

export class SubmitPaymentProofDto {
  @IsUrl()
  paymentProofUrl!: string;
}
