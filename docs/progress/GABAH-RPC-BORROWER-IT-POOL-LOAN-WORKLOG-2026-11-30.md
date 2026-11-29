# GABAH — RPC Borrower / IT MacBook Loan Flow Regression

- Date: 30 November 2026
- Related user-reported scenario: Agus Pratama / `sc.warehouse@foodstation.co.id` requests `IT-HLT-2026-0002` (MacBook Air M2), owner IT, from location RPC.
- Base: `fix/allow-nonoverlap-reserved-loans-2026-11-26` (PR #338, stacked on PR #336)
- Branch: `test/rpc-borrower-it-pool-loan-flow`
- Status: PostgreSQL integration added; exact-head CI pending.

## Regression coverage

- Verify the seeded borrower is Karyawan, division SC, office location OFF-RPC.
- Verify the borrower can see the IT-owned MacBook Air M2 pool asset in the asset list.
- Verify the historical seed loan `LOAN-2026-0001` is returned and does not block a new request.
- Submit the same single-asset payload shape used by `CreateLoanModal`; expect a pending-approval loan for the SC borrower with owner division IT.
- Approve the request as IT; expect the asset to become reserved.
- Submit a non-overlapping date range from the RPC borrower against the reserved asset; expect success.
- Submit an overlapping range; expect HTTP 409.

## Safety

- Runs only in the disposable PostgreSQL database created by CR-04/CR-05.
- No production data or live account sessions accessed.
- Test loans are confined to the disposable CI database and are discarded with it.
- No production data migration is added.

## Validation

- Exact-head CI pending.
- Browser UAT remains required with the actual RPC borrower and IT approver accounts.
