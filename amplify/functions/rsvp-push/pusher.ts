import { CreatePlatformEndpointCommand, PublishCommand, type SNSClient } from '@aws-sdk/client-sns';

interface Notice {
  title: string;
  body: string;
  /** Notices about one event stack together. */
  eventId: string;
}

/** Sends one notice to one device; false when Apple says that device is gone. */
export type Push = (token: string, notice: Notice) => Promise<boolean>;

const payload = ({ title, body, eventId }: Notice): string =>
  JSON.stringify({
    aps: { alert: { title, body }, sound: 'default', 'thread-id': eventId },
    link: '/activity',
  });

/**
 * Apple's push service, through the SNS platform application that holds our key with Apple. Until
 * someone makes it (docs/operations.md), every push is skipped with a line in the log.
 */
export const snsPush =
  (sns: SNSClient, PlatformApplicationArn: string): Push =>
  async (Token, notice) => {
    try {
      const { EndpointArn: TargetArn } = await sns.send(
        new CreatePlatformEndpointCommand({ PlatformApplicationArn, Token }),
      );
      const Message = JSON.stringify({ default: notice.body, APNS: payload(notice) });
      await sns.send(new PublishCommand({ TargetArn, MessageStructure: 'json', Message }));
    } catch (error) {
      const { name, message } = error instanceof Error ? error : new Error('Unknown');
      if (name === 'EndpointDisabledException') return false;
      // One phone's trouble is not the others': say so and carry on.
      console.error(`Push skipped: ${name} ${message}`);
    }
    return true;
  };
