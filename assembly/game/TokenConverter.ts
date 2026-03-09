import {
  ReentrancyGuard,
  ReentrancyLevel,
  Blockchain,
  Calldata,
  BytesWriter,
  AddressMemoryMap,
  StoredU256,
  StoredAddress,
  SafeMath,
  Revert,
  EMPTY_POINTER,
  Address,
} from '@btc-vision/btc-runtime/runtime';
import { u256 } from '@btc-vision/as-bignum/assembly';

// serverMint(address,uint256) selector on SAT contract
const SERVER_MINT_SELECTOR: u32 = 0xae5dfb39;

const serverPointer: u16 = Blockchain.nextPointer;
const satTokenPointer: u16 = Blockchain.nextPointer;
const totalConvertedPointer: u16 = Blockchain.nextPointer;
const maxConvertiblePointer: u16 = Blockchain.nextPointer;

/**
 * TokenConverter — Points to SAT token conversion contract.
 *
 * The game server calls convert() when a user requests conversion.
 * Tracks total converted, enforces the user conversion pool cap (40% of 210M = 84M SAT).
 * Difficulty curve applied off-chain by the server; this contract enforces the cap.
 *
 * Extends ReentrancyGuard because convert() makes a cross-contract call
 * to SAT.serverMint() via Blockchain.call().
 */
@final
export class TokenConverter extends ReentrancyGuard {
  protected readonly reentrancyLevel: ReentrancyLevel = ReentrancyLevel.STANDARD;

  private _authorizedServer: AddressMemoryMap;
  private _satTokenAddress: StoredAddress;
  private _totalConverted: StoredU256;
  private _maxConvertible: StoredU256;

  public constructor() {
    super();
    this._authorizedServer = new AddressMemoryMap(serverPointer);
    this._satTokenAddress = new StoredAddress(satTokenPointer);
    this._totalConverted = new StoredU256(totalConvertedPointer, EMPTY_POINTER);
    this._maxConvertible = new StoredU256(maxConvertiblePointer, EMPTY_POINTER);
  }

  public override onDeployment(_calldata: Calldata): void {
    // Max convertible = 40% of 210M SAT = 84,000,000 * 10^8
    this._maxConvertible.value = u256.fromU64(8_400_000_000_000_000);
  }

  /**
   * Set SAT token contract address. Deployer only.
   */
  @method({ name: 'tokenAddr', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  public setSatToken(calldata: Calldata): BytesWriter {
    this.onlyDeployer(Blockchain.tx.sender);
    const tokenAddr = calldata.readAddress();
    this._satTokenAddress.value = tokenAddr;
    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }

  /**
   * Authorize a server address. Deployer only.
   */
  @method({ name: 'serverAddr', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  public setServer(calldata: Calldata): BytesWriter {
    this.onlyDeployer(Blockchain.tx.sender);
    const serverAddr = calldata.readAddress();
    this._authorizedServer.set(serverAddr, u256.One);
    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }

  /**
   * Convert: server calls this to mint SAT tokens to a user.
   * Amount already calculated by server based on difficulty curve.
   */
  @method(
    { name: 'to', type: ABIDataTypes.ADDRESS },
    { name: 'amount', type: ABIDataTypes.UINT256 },
  )
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  public convert(calldata: Calldata): BytesWriter {
    const sender = Blockchain.tx.sender;
    const isServer = this._authorizedServer.get(sender);
    if (isServer.isZero()) {
      throw new Revert('TokenConverter: caller not authorized');
    }

    const to = calldata.readAddress();
    const amount = calldata.readU256();

    // Checks: verify cap
    const newTotal: u256 = SafeMath.add(this._totalConverted.value, amount);
    if (newTotal > this._maxConvertible.value) {
      throw new Revert('TokenConverter: conversion pool exhausted');
    }

    // Effects: update state BEFORE external call (CEI pattern)
    this._totalConverted.value = newTotal;

    // Interactions: cross-contract call to SAT.serverMint()
    const satAddr = this._satTokenAddress.value;
    if (satAddr.equals(Address.zero())) {
      throw new Revert('TokenConverter: SAT token address not set');
    }

    const mintCalldata: BytesWriter = new BytesWriter(68);
    mintCalldata.writeSelector(SERVER_MINT_SELECTOR);
    mintCalldata.writeAddress(to);
    mintCalldata.writeU256(amount);

    Blockchain.call(satAddr, mintCalldata, true);

    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }

  /**
   * Get total SAT tokens converted so far.
   */
  @method()
  @returns({ name: 'totalConverted', type: ABIDataTypes.UINT256 })
  public getTotalConverted(_calldata: Calldata): BytesWriter {
    const writer: BytesWriter = new BytesWriter(32);
    writer.writeU256(this._totalConverted.value);
    return writer;
  }

  /**
   * Get remaining convertible SAT tokens.
   */
  @method()
  @returns({ name: 'remaining', type: ABIDataTypes.UINT256 })
  public getRemaining(_calldata: Calldata): BytesWriter {
    const remaining: u256 = SafeMath.sub(this._maxConvertible.value, this._totalConverted.value);
    const writer: BytesWriter = new BytesWriter(32);
    writer.writeU256(remaining);
    return writer;
  }
}
