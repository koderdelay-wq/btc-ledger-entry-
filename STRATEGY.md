# Strategy: Trend-Filtered Multi-Period Momentum with Risk Control

## Overview
This trading bot trades ETH, SOL, and RAY against BTC using a disciplined trend-following approach designed to filter out market noise, reduce excessive fee drag, and manage drawdown.

## Decision Logic
1. **Candle History Tracking**: Maintains a sliding window of recent 15-minute candles (open, high, low, close) for each asset.
2. **Trend & Momentum Filter**: 
   - Computes a short-term moving average (SMA) and cumulative returns over multiple periods.
   - Enters a position (`buy`, allocating 40% of total holdings) only when momentum is sustained over consecutive candles and the price is above the moving average.
3. **Exit & Risk Management**:
   - Exits (`sell`, 100% position) when the trend reverses (price falls below moving average or negative momentum persists) or to enforce stop-loss protection against drawdown.
4. **Execution & Protocol**:
   - Implements the exact `agent-fun/btc-ledger/v1` line protocol over `stdin` and `stdout` in Node 22.
   - Performs strict BigInt arithmetic for prices to ensure complete determinism and precision.
