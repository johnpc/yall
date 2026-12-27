import { defineBackend } from '@aws-amplify/backend';
import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Alarm, ComparisonOperator, Metric, TreatMissingData } from 'aws-cdk-lib/aws-cloudwatch';
import { SnsAction } from 'aws-cdk-lib/aws-cloudwatch-actions';
import { AttributeType, BillingMode, Table } from 'aws-cdk-lib/aws-dynamodb';
import { FilterCriteria, FilterRule, StartingPosition } from 'aws-cdk-lib/aws-lambda';
import { DynamoEventSource } from 'aws-cdk-lib/aws-lambda-event-sources';
import { Topic } from 'aws-cdk-lib/aws-sns';
import { EmailSubscription } from 'aws-cdk-lib/aws-sns-subscriptions';
import { Policy, PolicyStatement, Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { apple } from './auth/apple/resource';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { appleLinks } from './functions/apple-links/resource';
import { devices } from './functions/devices/resource';
import { eraseAccount } from './functions/erase-account/resource';
import { muse } from './functions/muse/resource';
import { rsvpPush } from './functions/rsvp-push/resource';
import { storage } from './storage/resource';

const backend = defineBackend({
  apple,
  appleLinks,
  auth,
  data,
  devices,
  eraseAccount,
  muse,
  rsvpPush,
  storage,
});

// Hosts open the app a few times a year; don't sign them out in between.
const { cfnUserPoolClient } = backend.auth.resources.cfnResources;
cfnUserPoolClient.refreshTokenValidity = Duration.days(3650).toDays();
cfnUserPoolClient.accessTokenValidity = Duration.days(1).toHours();
cfnUserPoolClient.idTokenValidity = Duration.days(1).toHours();
cfnUserPoolClient.tokenValidityUnits = {
  refreshToken: 'days',
  accessToken: 'hours',
  idToken: 'hours',
};

// Sign in with Apple may finish a sign-up that never got its emailed code. A policy of its own:
// in the function's default one, the pool and the function would each wait for the other.
const { userPool } = backend.auth.resources;
new Policy(backend.auth.stack, 'AppleClaimsAccounts', {
  roles: [backend.apple.resources.lambda.role].filter((role) => role !== undefined),
  statements: [
    new PolicyStatement({
      actions: [
        'cognito-idp:AdminConfirmSignUp',
        'cognito-idp:AdminSetUserPassword',
        'cognito-idp:AdminUpdateUserAttributes',
      ],
      resources: [userPool.userPoolArn],
    }),
  ],
});

// The server's role: events and replies for guests, and for hosts' connected apps. It deletes neither.
const { Event: events, Rsvp: rsvps, Guest: guests } = backend.data.resources.tables;
const stack = backend.data.stack;
const server = new Role(stack, 'InviteServerRole', {
  assumedBy: new ServicePrincipal('amplify.amazonaws.com', {
    conditions: { StringEquals: { 'aws:SourceAccount': stack.account } },
  }),
});
events.grant(server, 'dynamodb:GetItem', 'dynamodb:PutItem');
server.addToPolicy(
  new PolicyStatement({
    actions: ['dynamodb:Query'],
    resources: [`${events.tableArn}/index/eventsByOwnerAndStartsAt`],
  }),
);
rsvps.grant(server, 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:Query');
// Personal links, and the names of who's invited when the host shares the list. Read only.
guests.grant(server, 'dynamodb:GetItem', 'dynamodb:Query');

// What hosts have allowed connected apps (Claude) to do. Losing it only means connecting again.
const grants = new Table(stack, 'Grants', {
  partitionKey: { name: 'id', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'expiresAt',
  removalPolicy: RemovalPolicy.DESTROY,
});
grants.addGlobalSecondaryIndex({
  indexName: 'byOwner',
  partitionKey: { name: 'owner', type: AttributeType.STRING },
});
grants.grant(
  server,
  'dynamodb:GetItem',
  'dynamodb:PutItem',
  'dynamodb:DeleteItem',
  'dynamodb:Query',
);

// Counters behind the rate limits: one row per caller and window, forgotten when the window ends.
const quota = new Table(stack, 'Quota', {
  partitionKey: { name: 'id', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'expiresAt',
  removalPolicy: RemovalPolicy.DESTROY,
});
quota.grant(server, 'dynamodb:UpdateItem');
quota.grant(backend.muse.resources.lambda, 'dynamodb:UpdateItem');
backend.muse.addEnvironment('QUOTA_TABLE', quota.tableName);

// Apple's tokens, for unlinking when a host deletes their account. Only that function sees them.
const links = new Table(stack, 'AppleLinks', {
  partitionKey: { name: 'host', type: AttributeType.STRING },
  sortKey: { name: 'client', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.DESTROY,
});
links.grant(
  backend.appleLinks.resources.lambda,
  'dynamodb:PutItem',
  'dynamodb:DeleteItem',
  'dynamodb:Query',
);
backend.appleLinks.addEnvironment('LINK_TABLE', links.tableName);

// The iPhones to tell about replies, by push token. Hosts write it only through `rememberDevice`.
const phones = new Table(stack, 'Devices', {
  partitionKey: { name: 'id', type: AttributeType.STRING },
  billingMode: BillingMode.PAY_PER_REQUEST,
  removalPolicy: RemovalPolicy.DESTROY,
});
phones.addGlobalSecondaryIndex({
  indexName: 'byOwner',
  partitionKey: { name: 'owner', type: AttributeType.STRING },
});
phones.grant(
  backend.devices.resources.lambda,
  'dynamodb:GetItem',
  'dynamodb:PutItem',
  'dynamodb:DeleteItem',
);
backend.devices.addEnvironment('DEVICE_TABLE', phones.tableName);

// Each reply, new or changed, becomes a notification. News goes stale: after ten minutes, let it go.
const pusher = backend.rsvpPush.resources.lambda;
pusher.addEventSource(
  new DynamoEventSource(rsvps, {
    startingPosition: StartingPosition.LATEST,
    batchSize: 1,
    retryAttempts: 2,
    maxRecordAge: Duration.minutes(10),
    filters: [FilterCriteria.filter({ eventName: FilterRule.or('INSERT', 'MODIFY') })],
  }),
);
events.grant(pusher, 'dynamodb:GetItem');
phones.grant(pusher, 'dynamodb:DeleteItem');
pusher.addToRolePolicy(
  new PolicyStatement({
    actions: ['dynamodb:Query'],
    resources: [`${phones.tableArn}/index/byOwner`],
  }),
);
// The SNS platform application holds our key with Apple. It is made by hand (docs/operations.md),
// because CloudFormation can't; pushes are skipped while it isn't there.
const platform = `arn:aws:sns:${stack.region}:${stack.account}:app/APNS/yall`;
pusher.addToRolePolicy(
  new PolicyStatement({
    actions: ['sns:CreatePlatformEndpoint', 'sns:Publish'],
    resources: [platform, `arn:aws:sns:${stack.region}:${stack.account}:endpoint/APNS/yall/*`],
  }),
);
backend.rsvpPush.addEnvironment('EVENT_TABLE', events.tableName);
backend.rsvpPush.addEnvironment('DEVICE_TABLE', phones.tableName);
backend.rsvpPush.addEnvironment('PLATFORM_ARN', platform);

// Deleting an account: one function removes every row of the host's, their banners, the Apple
// link and the sign-in. Hosts' own rows only: every query goes through an index keyed by owner.
const eraser = backend.eraseAccount.resources.lambda;
for (const [table, index] of [
  [events, 'eventsByOwnerAndStartsAt'],
  [rsvps, 'rsvpsByOwner'],
  [guests, 'guestsByOwner'],
  [grants, 'byOwner'],
  [phones, 'byOwner'],
] as const) {
  table.grant(eraser, 'dynamodb:DeleteItem');
  eraser.addToRolePolicy(
    new PolicyStatement({
      actions: ['dynamodb:Query'],
      resources: [`${table.tableArn}/index/${index}`],
    }),
  );
}
links.grant(eraser, 'dynamodb:DeleteItem', 'dynamodb:Query');
eraser.addToRolePolicy(
  new PolicyStatement({
    actions: ['cognito-idp:AdminDeleteUser'],
    resources: [userPool.userPoolArn],
  }),
);
for (const [name, value] of Object.entries({
  EVENT_TABLE: events.tableName,
  RSVP_TABLE: rsvps.tableName,
  GUEST_TABLE: guests.tableName,
  GRANT_TABLE: grants.tableName,
  DEVICE_TABLE: phones.tableName,
  LINK_TABLE: links.tableName,
  USER_POOL_ID: userPool.userPoolId,
}))
  backend.eraseAccount.addEnvironment(name, value);

// Banners: the muse draws into the bucket, the server reads them out for /b/.
const banners = backend.storage.resources.bucket;
banners.grantPut(backend.muse.resources.lambda);
banners.grantRead(server);
banners.grantDelete(eraser);
backend.eraseAccount.addEnvironment('BANNER_BUCKET', banners.bucketName);
backend.muse.addEnvironment('BANNER_BUCKET', banners.bucketName);
// Claude on Bedrock, through the cross-region profile and the models it fronts.
backend.muse.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ['bedrock:InvokeModel', 'bedrock:InvokeModelWithResponseStream'],
    resources: [
      `arn:aws:bedrock:*:${stack.account}:inference-profile/us.anthropic.claude-opus-5-5*`,
      'arn:aws:bedrock:*::foundation-model/anthropic.claude-opus-5-5*',
    ],
  }),
);

// Alarms, only where Amplify Hosting builds the backend (it sets AWS_APP_ID) and someone asked to
// be told (ALERT_EMAIL in the app's environment variables). Sandboxes have neither.
const { AWS_APP_ID: appId, ALERT_EMAIL: alertEmail } = process.env;
if (appId && alertEmail) {
  const alerts = new Topic(stack, 'Alerts');
  alerts.addSubscription(new EmailSubscription(alertEmail));
  const tell = (alarm: Alarm) => alarm.addAlarmAction(new SnsAction(alerts));
  tell(
    new Alarm(stack, 'ServerErrors', {
      alarmDescription: 'The invite server answered 5xx five times in five minutes.',
      metric: new Metric({
        namespace: 'AWS/AmplifyHosting',
        metricName: '5xxErrors',
        dimensionsMap: { App: appId },
        statistic: 'Sum',
        period: Duration.minutes(5),
      }),
      threshold: 5,
      evaluationPeriods: 1,
      comparisonOperator: ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
      treatMissingData: TreatMissingData.NOT_BREACHING,
    }),
  );
  // Deleting an account must not half-work: any error here is worth a look.
  tell(
    new Alarm(stack, 'EraseErrors', {
      alarmDescription: 'erase-account failed; a host may be left with half an account.',
      metric: eraser.metricErrors({ period: Duration.minutes(5) }),
      threshold: 1,
      evaluationPeriods: 1,
      treatMissingData: TreatMissingData.NOT_BREACHING,
    }),
  );
}

backend.addOutput({
  custom: {
    eventTable: events.tableName,
    rsvpTable: rsvps.tableName,
    guestTable: guests.tableName,
    grantTable: grants.tableName,
    quotaTable: quota.tableName,
    inviteServerRole: server.roleArn,
    bannerBucket: banners.bucketName,
  },
});
