import { Processor, WorkerHost } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import { Job } from 'bullmq';
import { PinoLogger } from 'nestjs-pino';
import { Resend } from 'resend';
import {
  EMAIL_QUEUE,
  NewOrderAlertJobData,
  OrderConfirmationJobData,
} from '../email.types';

@Processor(EMAIL_QUEUE)
export class EmailProcessor extends WorkerHost {
  private readonly resend: Resend | null;
  private readonly fromEmail: string;

  constructor(
    private readonly config: ConfigService,
    private readonly logger: PinoLogger,
  ) {
    super();
    this.logger.setContext(EmailProcessor.name);

    const apiKey = this.config.get<string>('RESEND_API_KEY');
    this.resend = apiKey ? new Resend(apiKey) : null;
    this.fromEmail =
      this.config.get<string>('RESEND_FROM_EMAIL') ??
      'ApniDukaan <no-reply@apnidukaan.com>';
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case 'order-confirmation':
        return this.sendOrderConfirmation(job.data as OrderConfirmationJobData);
      case 'new-order-alert':
        return this.sendNewOrderAlert(job.data as NewOrderAlertJobData);
      default:
        this.logger.warn({ jobName: job.name }, 'Unknown email job');
    }
  }

  private async sendOrderConfirmation(data: OrderConfirmationJobData) {
    await this.send(
      data.to,
      `Your order at ${data.storeName} is confirmed`,
      `<p>Thanks for your order! Your total was Rs. ${data.total}. We'll notify you as your order progresses.</p>`,
    );
  }

  private async sendNewOrderAlert(data: NewOrderAlertJobData) {
    await this.send(
      data.to,
      `New order received on ${data.storeName}`,
      `<p>You have a new order (Rs. ${data.total}) waiting in your seller dashboard.</p>`,
    );
  }

  private async send(to: string, subject: string, html: string) {
    if (!this.resend) {
      this.logger.info(
        { to, subject },
        'RESEND_API_KEY not set — skipping email send',
      );
      return;
    }

    try {
      await this.resend.emails.send({
        from: this.fromEmail,
        to,
        subject,
        html,
      });
    } catch (err: unknown) {
      this.logger.error({ err, to, subject }, 'Failed to send email');
    }
  }
}
