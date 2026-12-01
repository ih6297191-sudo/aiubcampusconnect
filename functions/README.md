# Cloud Functions scaffold

Phase 1 intentionally exports no callable or HTTP functions. The Admin SDK and Functions SDK are present for local emulator development; nothing here grants privileges or changes production data.

## First-admin bootstrap procedure for a future approved phase

Do not grant an admin role during Phase 1. Once the admin backend and its authorization checks have been reviewed:

1. Have the project owner verify the exact production project ID and enable MFA on the operator account.
2. Create the intended admin's Firebase Authentication account through the approved process and verify the account's institutional email.
3. Run a reviewed one-time bootstrap utility from a trusted workstation or Cloud Shell using Google Cloud Application Default Credentials and least-privilege IAM. The utility must require an explicit production project ID and target UID, confirm the verified email, set the custom claim, create the active `adminUsers/{uid}` record, and record who bootstrapped the account and when.
4. Verify the claim and admin access after refreshing the user's token, then disable or remove the one-time utility.

The utility must never be exposed as a browser action or public callable function. Do not use a downloaded service-account key or commit credentials. To revoke an admin later, use a trusted server-side operation to deactivate the admin record, remove the claim, and revoke refresh tokens.
