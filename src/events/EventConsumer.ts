import amqp from 'amqplib';
import { paymentEventHandler } from '../handlers/PaymentEventHandler';

interface Event {
  type: string;
  timestamp: string;
  payload: Record<string, unknown>;
  metadata: {
    correlationId: string;
    source: string;
  };
}

export class EventConsumer {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private connection: any = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private channel: any = null;
  private readonly queueName = 'notif-service.all';
  private readonly rabbitmqUrl: string;

  constructor(rabbitmqUrl?: string) {
    this.rabbitmqUrl = rabbitmqUrl || process.env.RABBITMQ_URL || 'amqp://localhost:5672';
  }

  async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(this.rabbitmqUrl);
      this.channel = await this.connection.createChannel();

      // Bind to payment events
      await this.channel.assertExchange('payment.events', 'topic', { durable: true });
      await this.channel.assertQueue(this.queueName, { durable: true });

      // Subscribe to all payment events using wildcard
      await this.channel.bindQueue(this.queueName, 'payment.events', 'payment.#');

      // Also bind to document events if exchange exists
      try {
        await this.channel.assertExchange('document.events', 'topic', { durable: true });
        await this.channel.bindQueue(this.queueName, 'document.events', 'document.#');
      } catch {
        console.log('document.events exchange not available yet');
      }

      console.log('Connected to RabbitMQ and bound to all events');
    } catch (error) {
      console.error('Failed to connect to RabbitMQ:', error);
      throw error;
    }
  }

  async startConsuming(): Promise<void> {
    if (!this.channel) {
      throw new Error('Channel not initialized');
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this.channel.consume(this.queueName, async (msg: any) => {
      if (!msg) return;

      try {
        const event: Event = JSON.parse(msg.content.toString());
        console.log(`Received event: ${event.type}`);

        await this.routeEvent(event);
        this.channel?.ack(msg);
      } catch (error) {
        console.error('Error processing event:', error);
        this.channel?.nack(msg, false, false); // Don't requeue bad messages
      }
    });

    console.log('Started consuming all events');
  }

  private async routeEvent(event: Event): Promise<void> {
    const payload = event.payload as any;

    switch (event.type) {
      case 'payment.created':
        await paymentEventHandler.handlePaymentCreated({ ...event, payload });
        break;

      case 'payment.completed':
        await paymentEventHandler.handlePaymentCompleted({ ...event, payload });
        break;

      case 'payment.failed':
        await paymentEventHandler.handlePaymentFailed({ ...event, payload });
        break;

      case 'document.generated':
        await paymentEventHandler.handleDocumentGenerated({ ...event, payload });
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
      console.log('Disconnected from RabbitMQ');
    } catch (error) {
      console.error('Error disconnecting:', error);
    }
  }
}

export const eventConsumer = new EventConsumer();
