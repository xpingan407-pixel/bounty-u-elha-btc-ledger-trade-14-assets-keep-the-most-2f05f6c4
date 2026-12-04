# Strategy

The bot trades ETH, SOL and RAY against BTC on 15-minute candles and keeps BTC otherwise.

- **Trend filter.** An asset is tradeable only while its latest close is above the mean of its last 24 closes: dips are bought in a rising market, not in a falling one.
- **Entry.** When the latest close is at least 0.4% below the close 4 steps earlier and the trend filter holds, the bot buys 100% of total holdings of that asset.
- **Stop.** A position is sold when its price falls 2% below the close at which it was bought.
- **Take profit.** A position is sold when its price rises 10% above that close.
- **Trend break.** A position is sold when the price falls 1% below the 24-close mean, whatever the gain.
- **Re-entry.** After an exit the bot waits for the next qualifying dip; it does not chase.

Every threshold is fixed; no randomness is used, so two runs give the same answers.
