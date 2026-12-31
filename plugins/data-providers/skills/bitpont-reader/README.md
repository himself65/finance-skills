# Bitpont reader

Use the [hosted Bitpont MCP server](https://www.bitpont.com/help/ai-agents/connect-bitpont-mcp/)
to check a quote or reserve without providing a wallet. The reader keeps the
minimum output, quoted fees and additional source costs in their own units.

## Example questions

- What is the minimum USDC output for a [0.01 SOL swap](https://www.bitpont.com/swap/sol/usdc/) at 50 bps?
- For [100 USDC from Ethereum to Base](https://www.bitpont.com/bridge/ethereum/usdc/base/usdc/), what extra source fee does the quote show?
- Is the [Aave USDC reserve on Base](https://www.bitpont.com/earn/base/aave/usdc/) active? Show the supply APY and variable borrow APR.

## Setup

Use an MCP client with Streamable HTTP support and a calculation tool for exact
unit conversions. Add `https://www.bitpont.com/api/v1/mcp` to your client
following the connection guide above. This skill installs no server and
needs no signing key. Public reads depend on availability and rate limits.

The [skill](SKILL.md) contains the three example requests, permission checks
and output rules. It covers quotes and reserve observations only.
