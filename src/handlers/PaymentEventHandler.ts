interface PaymentEvent {
  type: string;
  timestamp: string;
  payload: {
    id: string;
    caseId: string;
    debtorId: string;
    amount: number;
    currency: string;
    status: string;
    method?: string;
  };
  metadata: {
    correlationId: string;
    source: string;
  };
}

interface DocumentEvent {
  type: string;
  timestamp: string;
  payload: {
    id: string;
    caseId: string;
    debtorId: string;
    title: string;
    fileUrl?: string;
  };
  metadata: {
    correlationId: string;
    source: string;
  };
}

export class PaymentEventHandler {
  async handlePaymentCreated(event: PaymentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Payment created: ${event.payload.id}`);
    console.log(`  Case: ${event.payload.caseId}`);
    console.log(`  Debtor: ${event.payload.debtorId}`);
    console.log(`  Amount: ${event.payload.amount} ${event.payload.currency}`);

    // In production: send email/SMS to debtor
    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Potwierdzenie zlozenia platnosci',
      body: `Dziekujemy za zlozenie platnosci na kwote ${event.payload.amount} ${event.payload.currency}.
             Numer referencyjny: ${event.payload.id}`,
    });
  }

  async handlePaymentCompleted(event: PaymentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Payment completed: ${event.payload.id}`);

    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Platnosc zaksiegowana',
      body: `Twoja platnosc ${event.payload.id} zostala pomyslnie zaksiegowana.`,
    });
  }

  async handlePaymentFailed(event: PaymentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Payment failed: ${event.payload.id}`);

    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Problem z platnoscia',
      body: `Niestety, wystapil problem z przetworzeniem platnosci ${event.payload.id}.
             Prosimy o kontakt.`,
    });

    // Also notify internal team
    await this.sendNotification({
      type: 'INTERNAL',
      recipient: 'payment-team',
      subject: `Payment Failed: ${event.payload.id}`,
      body: `Payment ${event.payload.id} for case ${event.payload.caseId} has failed.`,
    });
  }

  async handleDocumentGenerated(event: DocumentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Document generated: ${event.payload.id}`);
    console.log(`  Title: ${event.payload.title}`);

    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Nowy dokument dostepny',
      body: `Dokument "${event.payload.title}" jest gotowy do pobrania.`,
      attachments: event.payload.fileUrl ? [event.payload.fileUrl] : undefined,
    });
  }

  /**
   * Handle refund requested event
   * NOTE: This handler is not documented in events.md!
   */
  async handleRefundRequested(event: PaymentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Refund requested: ${event.payload.id}`);
    console.log(`  Original payment: ${event.payload.id}`);
    console.log(`  Amount: ${event.payload.amount} ${event.payload.currency}`);

    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Wniosek o zwrot przyjety',
      body: `Twoj wniosek o zwrot platnosci na kwote ${event.payload.amount} ${event.payload.currency} zostal przyjety do rozpatrzenia.
             Numer sprawy: ${event.payload.caseId}`,
    });

    // Notify internal team
    await this.sendNotification({
      type: 'INTERNAL',
      recipient: 'refund-team',
      subject: `Refund Request: ${event.payload.id}`,
      body: `New refund request for case ${event.payload.caseId}. Amount: ${event.payload.amount} ${event.payload.currency}`,
    });
  }

  /**
   * Handle refund processed event
   * NOTE: This handler is not documented in events.md!
   */
  async handleRefundProcessed(event: PaymentEvent): Promise<void> {
    console.log(`[NOTIFICATION] Refund processed: ${event.payload.id}`);

    await this.sendNotification({
      type: 'EMAIL',
      recipient: event.payload.debtorId,
      subject: 'Zwrot zrealizowany',
      body: `Twoj zwrot platnosci na kwote ${event.payload.amount} ${event.payload.currency} zostal zrealizowany.
             Srodki zostana przekazane w ciagu 3-5 dni roboczych.`,
    });
  }

  private async sendNotification(notification: {
    type: string;
    recipient: string;
    subject: string;
    body: string;
    attachments?: string[];
  }): Promise<void> {
    // In production: integrate with email/SMS provider
    console.log(`[SEND ${notification.type}] To: ${notification.recipient}`);
    console.log(`  Subject: ${notification.subject}`);
    console.log(`  Body: ${notification.body.substring(0, 100)}...`);

    // Log to notification history
    this.logNotification(notification);
  }

  private logNotification(notification: {
    type: string;
    recipient: string;
    subject: string;
    body: string;
  }): void {
    const log = {
      timestamp: new Date().toISOString(),
      ...notification,
    };
    console.log('[LOG]', JSON.stringify(log));
  }
}

export const paymentEventHandler = new PaymentEventHandler();
