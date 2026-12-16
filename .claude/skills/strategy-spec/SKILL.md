---
name: strategy-spec
description: Use when the trader describes a trading idea in words and wants it tested in the QTF strategy lab. Interviews him one question at a time until every rule is exact, then writes the onBar code and saves it with a kill criterion decided before the first test. Adapted from The Claude Quant Playbook (hft.md), chapter 4.
---
# From idea to a testable strategy

Ask one question at a time until every field is a number or an exact rule. The words "strong", "weak", "clean", "trending" are not allowed in the final spec.

## Spec
- Why it might work: which source of edge (risk premium, behaviour, structure). One or two sentences.
- Instrument and timeframe: NQ/MNQ or GC/MGC/XAUUSD, bar size that is loaded (check data_coverage).
- Session and time window (NY time): when entries are allowed, last entry, when to be flat.
- Signal: exact formula computed at the close of bar i.
- Entry: market next bar / limit at price / stop at price, and for how many bars the order lives.
- Stop and target: exact prices or distances (points, ATR, structure level).
- Management: move stop? partials? (the engine trades one position, all in/all out).
- Filters: news days, min/max range, weekday.
- Sizing and costs: $ risk per trade, fee, slippage.
- Kill: the result that drops the idea (e.g. OOS EV < 0.1R on 50+ trades, or fails at 2× costs). Write it BEFORE the first run.

## Then
1. Write the code in the lab contract (`params`, `init`, `onBar`), using only data up to bar i.
2. save_strategy with notes = why, kill = the kill rule, setup = his journal code if this models one of his setups.
3. run_backtest, then review it with the backtest-reviewer skill before talking about results.
4. List the three most likely ways this idea fails.
