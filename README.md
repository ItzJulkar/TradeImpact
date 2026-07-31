# Trade Impact

Live perpetual taker-fee and executable slippage dashboard for $1K, $10K and $100K trades across the eight FundArb venues.

- Frontend: static Vercel site
- API: FundArb VPS `/api/impact` and `/api/impact/bases`
- Metrics: book/RFQ slippage %, slippage dollars, base taker fee dollars, total execution cost

Variational publishes indicative $1K and $100K RFQ points. Its $10K point is explicitly marked as a log-notional interpolation estimate. Account-specific VIP discounts and promotions are not included.
