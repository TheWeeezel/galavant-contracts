# Galavant Contracts

Smart contracts for **Galavant**, a bike-to-earn game on Bitcoin via [OPNet](https://opnet.org).

Ride bikes, earn SAT points off-chain, convert them to SAT tokens on-chain, and swap for BTC on [Motoswap](https://motoswap.org).

## Architecture

Galavant uses a **hybrid custody** model:

- **On-chain (this repo):** NFT ownership (bikes, parts) and token operations (SAT minting, conversion). Thin wrappers around OPNet's OP_20/OP_721 standards.
- **Off-chain (private):** Game state, earning formulas, energy systems, anti-cheat, difficulty curves, API server, mobile app.

The contracts are intentionally minimal. All game logic lives server-side, keeping on-chain complexity low and gas costs predictable.

## Contracts

| Contract | Standard | Description |
|---|---|---|
| **SAT** | OP_20 | Fungible token (210M max supply, 8 decimals). Minter whitelist for server-authorized minting. |
| **BikeNFT** | OP_721 | Non-fungible bike tokens. Server-authorized mint/burn. Game attributes stored off-chain. |
| **PartNFT** | OP_721 | Non-fungible part tokens (earning, luck, recovery, durability). Socketed into bikes off-chain. |
| **TokenConverter** | Custom | Converts off-chain SAT points to on-chain SAT tokens. Enforces 84M token pool cap (40% of supply). Cross-contract calls SAT.serverMint(). |

## Testnet Addresses

Deployed on OPNet Testnet (Signet fork):

| Contract | Address |
|---|---|
| SAT | `opt1sqqeexeag43p2h5watlvaaavxs0gfue4lxuurvfm4` |
| BikeNFT | `opt1sqqjknk5q3y604z9tnzhvzq4jntrwpl9qhshykgm7` |
| PartNFT | `opt1sqzwhmj7tz6a5pw57xz74gutaemd004cdru77jlr8` |
| TokenConverter | `opt1sqpzem4gpd4nxlgqghpm96c6597tsjf42juej3zue` |

## Build

Requires Node.js 20+ and pnpm.

```bash
pnpm install
pnpm build
```

This compiles all 4 contracts to WebAssembly in `build/`:
- `build/sat.wasm` -- SAT token
- `build/bike-nft.wasm` -- BikeNFT
- `build/part-nft.wasm` -- PartNFT
- `build/token-converter.wasm` -- TokenConverter

Build individual contracts:
```bash
pnpm build:sat
pnpm build:bike
pnpm build:part
pnpm build:converter
```

## Stack

- [AssemblyScript](https://www.assemblyscript.org/) compiled to WASM
- [@btc-vision/btc-runtime](https://www.npmjs.com/package/@btc-vision/btc-runtime) -- OPNet smart contract runtime (OP_20, OP_721, ReentrancyGuard)
- [@btc-vision/opnet-transform](https://www.npmjs.com/package/@btc-vision/opnet-transform) -- AssemblyScript transform for OPNet decorators (@method, @returns, @emit)

## ABIs

Type-safe ABI definitions and TypeScript interfaces are in `abis/`. Use with the [opnet](https://www.npmjs.com/package/opnet) SDK:

```typescript
import { getContract } from 'opnet';
import { SATAbi } from './abis/SAT.abi';
import type { ISAT } from './abis/SAT';

const sat = getContract<ISAT>(satAddress, SATAbi, provider);
const balance = await sat.balanceOf(userAddress);
```

## License

MIT
