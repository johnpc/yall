import { defineBackend } from '@aws-amplify/backend';
import { Duration } from 'aws-cdk-lib';
import { Role, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { auth } from './auth/resource';
import { data } from './data/resource';

const backend = defineBackend({ auth, data });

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

// The invite server's role: read events, and read and write replies. Nothing else.
const { Event: events, Rsvp: rsvps } = backend.data.resources.tables;
const stack = backend.data.stack;
const server = new Role(stack, 'InviteServerRole', {
  assumedBy: new ServicePrincipal('amplify.amazonaws.com', {
    conditions: { StringEquals: { 'aws:SourceAccount': stack.account } },
  }),
});
events.grant(server, 'dynamodb:GetItem');
rsvps.grant(server, 'dynamodb:GetItem', 'dynamodb:PutItem', 'dynamodb:Query');

backend.addOutput({
  custom: {
    eventTable: events.tableName,
    rsvpTable: rsvps.tableName,
    inviteServerRole: server.roleArn,
  },
});
