import {
  OP20,
  OP20InitParameters,
  Blockchain,
  Calldata,
  BytesWriter,
  AddressMemoryMap,
  Revert,
} from '@btc-vision/btc-runtime/runtime';
import { u256 } from '@btc-vision/as-bignum/assembly';

const minterPointer: u16 = Blockchain.nextPointer;

/**
 * SAT Token — OP_20 fungible token for M2E-OPNet.
 * Max supply: 210,000,000 SAT (8 decimals), homage to Bitcoin's 21M.
 * Only the authorized minter (TokenConverter / game server) can mint.
 */
@final
export class SAT extends OP20 {
  private _minter: AddressMemoryMap;

  public constructor() {
    super();
    this._minter = new AddressMemoryMap(minterPointer);
  }

  public override onDeployment(_calldata: Calldata): void {
    // 210,000,000 × 10^8 = 21,000,000,000,000,000
    const maxSupply: u256 = u256.fromU64(21_000_000_000_000_000);

    this.instantiate(new OP20InitParameters(
      maxSupply,
      8,
      'SAT Move-to-Earn',
      'SAT',
    ));
  }

  /**
   * Set an address as authorized minter. Only deployer can call.
   */
  @method({ name: 'minterAddress', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  public setMinter(calldata: Calldata): BytesWriter {
    this.onlyDeployer(Blockchain.tx.sender);
    const minterAddress = calldata.readAddress();
    this._minter.set(minterAddress, u256.One);
    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }

  /**
   * Remove minter authorization. Only deployer can call.
   */
  @method({ name: 'minterAddress', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  public removeMinter(calldata: Calldata): BytesWriter {
    this.onlyDeployer(Blockchain.tx.sender);
    const minterAddress = calldata.readAddress();
    this._minter.set(minterAddress, u256.Zero);
    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }

  /**
   * Check if an address is an authorized minter.
   */
  @method({ name: 'addr', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'isMinter', type: ABIDataTypes.BOOL })
  public isMinter(calldata: Calldata): BytesWriter {
    const addr = calldata.readAddress();
    const result = this._minter.get(addr);
    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(!result.isZero());
    return writer;
  }

  /**
   * Mint SAT tokens to an address. Only authorized minter can call.
   * Used by TokenConverter contract when users convert points to tokens.
   */
  @method(
    { name: 'to', type: ABIDataTypes.ADDRESS },
    { name: 'amount', type: ABIDataTypes.UINT256 },
  )
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  @emit('Minted')
  public serverMint(calldata: Calldata): BytesWriter {
    const sender = Blockchain.tx.sender;
    const isMinterVal = this._minter.get(sender);
    if (isMinterVal.isZero()) {
      throw new Revert('SAT: caller is not an authorized minter');
    }

    const to = calldata.readAddress();
    const amount = calldata.readU256();

    this._mint(to, amount);

    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }
}
