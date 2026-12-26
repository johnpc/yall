import { randomBytes } from 'node:crypto';
import {
  AdminConfirmSignUpCommand,
  AdminSetUserPasswordCommand,
  AdminUpdateUserAttributesCommand,
  type CognitoIdentityProviderClient,
} from '@aws-sdk/client-cognito-identity-provider';

interface Account {
  UserPoolId: string;
  Username: string;
}

/**
 * Hands an account that never entered its emailed code to the person Apple vouches for.
 * Anyone could have started that sign-up, so its password is replaced before it is confirmed.
 */
export async function claimUnconfirmed(
  cognito: Pick<CognitoIdentityProviderClient, 'send'>,
  account: Account,
): Promise<void> {
  const Password = `Aa1!${randomBytes(32).toString('base64url')}`;
  await cognito.send(new AdminSetUserPasswordCommand({ ...account, Password, Permanent: true }));
  await cognito.send(new AdminConfirmSignUpCommand(account)).catch(ignoreConfirmed);
  const UserAttributes = [{ Name: 'email_verified', Value: 'true' }];
  await cognito.send(new AdminUpdateUserAttributesCommand({ ...account, UserAttributes }));
}

/** Setting a permanent password can already have confirmed the account. */
function ignoreConfirmed(error: Error): void {
  if (error.name !== 'NotAuthorizedException') throw error;
}
