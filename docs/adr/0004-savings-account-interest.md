# Savings account Profit comes from interest credits

Record each payment of Interest as one InterestCredited event on a savings account. Its amount is the total credited in PLN for the whole period, from the first month through the last month, inclusive. The last month may be the month of the credit or an earlier one. The credit date follows the stream's usual date order (ADR 0002).

The balance increases by the amount once, on the credit date. The account's Profit is the sum of its InterestCredited amounts, ignoring Removed events. Separate payments may cover the same month. Until the first credit is recorded, Profit is unknown. The account stays outside investment Wallet Profit and Time-weighted return.

## Considered Options

- Infer interest from the title of a deposit or the time between deposits. Neither reliably distinguishes money put in by the owner from money earned.

## Consequences

- Existing deposits, including interest previously entered as a deposit, keep their effect on the balance and contribute nothing to Profit. Leave them in place. Adding another credit for the same payment would count the money twice.
