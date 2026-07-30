export const EMAIL_QUEUE = 'email';

export type EmailJobName = 'order-confirmation' | 'new-order-alert';

export interface OrderConfirmationJobData {
  to: string;
  orderId: string;
  storeName: string;
  total: number;
}

export interface NewOrderAlertJobData {
  to: string;
  orderId: string;
  storeName: string;
  total: number;
}
