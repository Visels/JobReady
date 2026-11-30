# Test account credits

`User.isTestAccount` enables unlimited Jiandae preparation credits for an explicitly designated account. It defaults to false and is managed server-side; profile and signup forms do not set it. It does not grant administrative privileges.

The credit ledger funds a reservation's shortfall inside the existing locked transaction, then creates the normal reservation. Grants are marked `unlimited_test_account` and tied to the reservation's idempotency key. Repeated requests cannot duplicate funding, and interview/tailoring consumption and release remain auditable. This is ongoing access, rather than a large finite grant.

The dashboard, account menu, and billing page display “Unlimited credits” and identify the account as a test account. Normal accounts keep their existing credit checks. Disabling the flag restores those checks for future reservations.

Provider API billing and ordinary interview duration and request limits remain in place.

Validate against an isolated local database with `JOBREADY_ALLOW_DB_TESTS=true` using `npm run test:test-account-credits` and `npm run test:ledger`. The dedicated test covers concurrent operations, repeated use, idempotency, consumption, display, normal-account isolation, and disabling test access.
