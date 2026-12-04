# Strategy

- The bot trades ETH, SOL, and RAY against BTC on 15-minute candles; BTC is retained otherwise.
- It buys when a coin closes at least 0.4% below its close four candles earlier, provided the latest close is still above the 24-candle average.
- Entry orders use 100% of the asset allocation. Orders are applied on the next consecutive candle; a gap cancels the pending order.
- A holding is sold on a 2% loss from entry, a 10% gain, or when price falls 1% below its 24-candle average.
- After selling, it waits for a fresh qualifying entry signal rather than chasing the price.
