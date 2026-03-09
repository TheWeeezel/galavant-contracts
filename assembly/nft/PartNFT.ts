import {
  OP721,
  OP721InitParameters,
  Blockchain,
  Calldata,
  BytesWriter,
  AddressMemoryMap,
  SafeMath,
  Revert,
} from '@btc-vision/btc-runtime/runtime';
import { u256 } from '@btc-vision/as-bignum/assembly';

const minterPointer: u16 = Blockchain.nextPointer;

/**
 * PartNFT — OP_721 for part items (bike components).
 * Type (earning/luck/recovery/durability) + level stored in backend metadata.
 */
@final
export class PartNFT extends OP721 {
  private _minter: AddressMemoryMap;

  public constructor() {
    super();
    this._minter = new AddressMemoryMap(minterPointer);
  }

  public override onDeployment(_calldata: Calldata): void {
    this.instantiate(new OP721InitParameters(
      'M2E Part',
      'M2EPART',
      'https://api.m2e-opnet.com/part/metadata/',
      new u256(10_000_000), // 10M max supply
      'https://api.m2e-opnet.com/art/images/part-banner.png',
      'https://api.m2e-opnet.com/art/images/part-icon.png',
      'https://m2e-opnet.com',
      'Move-to-Earn part NFTs on Bitcoin via OPNet',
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
   * Server-authorized mint. Returns minted tokenId.
   */
  @method({ name: 'to', type: ABIDataTypes.ADDRESS })
  @returns({ name: 'tokenId', type: ABIDataTypes.UINT256 })
  @emit('Transferred')
  public serverMint(calldata: Calldata): BytesWriter {
    const sender = Blockchain.tx.sender;
    const isMinterVal = this._minter.get(sender);
    if (isMinterVal.isZero()) {
      throw new Revert('PartNFT: caller is not an authorized minter');
    }

    const to = calldata.readAddress();
    const tokenId: u256 = this._nextTokenId.value;
    this._mint(to, tokenId);
    this._nextTokenId.value = SafeMath.add(tokenId, u256.One);

    const writer: BytesWriter = new BytesWriter(32);
    writer.writeU256(tokenId);
    return writer;
  }

  /**
   * Server-authorized burn for re-importing parts back into the game.
   */
  @method({ name: 'tokenId', type: ABIDataTypes.UINT256 })
  @returns({ name: 'success', type: ABIDataTypes.BOOL })
  @emit('Transferred')
  public serverBurn(calldata: Calldata): BytesWriter {
    const sender = Blockchain.tx.sender;
    const isMinterVal = this._minter.get(sender);
    if (isMinterVal.isZero()) {
      throw new Revert('PartNFT: caller is not an authorized minter');
    }

    const tokenId = calldata.readU256();

    // Temporarily approve minter so _burn's auth check passes
    this.tokenApprovalMap.set(tokenId, this._u256FromAddress(sender));

    this._burn(tokenId);

    const writer: BytesWriter = new BytesWriter(1);
    writer.writeBoolean(true);
    return writer;
  }
}
