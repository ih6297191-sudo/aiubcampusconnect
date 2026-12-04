# First-admin bootstrap

There is no admin user or bootstrap script in this phase. When the admin backend is ready, an authorized project owner should:

1. Confirm the production project ID and enable MFA on the operator account.
2. Create and verify the intended admin's Firebase Authentication account through the approved institutional process.
3. Use a reviewed, one-time server-side bootstrap tool from a trusted environment authenticated with Google Cloud Application Default Credentials and least-privilege IAM. The tool must check the exact production project and target UID, set the custom claim, create the active `adminUsers/{uid}` record, and record the bootstrap event.
4. Verify access, then remove or disable the one-time bootstrap tool. Never grant a role from the browser, through a public callable endpoint, or by committing credentials.

The bootstrap tool will be implemented and reviewed only in a later approved phase. To revoke access, a trusted server-side operation must deactivate the admin record, remove the custom claim, and revoke refresh tokens.
