import { Address, AddressMap, ExtendedAddressMap, SchnorrSignature } from '@btc-vision/transaction';
import { CallResult, OPNetEvent, IOP_NETContract } from 'opnet';

// ------------------------------------------------------------------
// Event Definitions
// ------------------------------------------------------------------
export type TransferredEvent = {
    readonly operator: Address;
    readonly from: Address;
    readonly to: Address;
    readonly amount: bigint;
};

// ------------------------------------------------------------------
// Call Results
// ------------------------------------------------------------------

/**
 * @description Represents the result of the setMinter function call.
 */
export type SetMinter = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the serverMint function call.
 */
export type ServerMint = CallResult<
    {
        tokenId: bigint;
    },
    OPNetEvent<TransferredEvent>[]
>;

/**
 * @description Represents the result of the serverBurn function call.
 */
export type ServerBurn = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<TransferredEvent>[]
>;

// ------------------------------------------------------------------
// IBikeNFT
// ------------------------------------------------------------------
export interface IBikeNFT extends IOP_NETContract {
    setMinter(minterAddress: Address): Promise<SetMinter>;
    serverMint(to: Address): Promise<ServerMint>;
    serverBurn(tokenId: bigint): Promise<ServerBurn>;
}
