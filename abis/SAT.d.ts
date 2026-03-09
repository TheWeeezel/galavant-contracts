import { Address, AddressMap, ExtendedAddressMap, SchnorrSignature } from '@btc-vision/transaction';
import { CallResult, OPNetEvent, IOP_NETContract } from 'opnet';

// ------------------------------------------------------------------
// Event Definitions
// ------------------------------------------------------------------
export type MintedEvent = {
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
 * @description Represents the result of the removeMinter function call.
 */
export type RemoveMinter = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the isMinter function call.
 */
export type IsMinter = CallResult<
    {
        isMinter: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the serverMint function call.
 */
export type ServerMint = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<MintedEvent>[]
>;

// ------------------------------------------------------------------
// ISAT
// ------------------------------------------------------------------
export interface ISAT extends IOP_NETContract {
    setMinter(minterAddress: Address): Promise<SetMinter>;
    removeMinter(minterAddress: Address): Promise<RemoveMinter>;
    isMinter(addr: Address): Promise<IsMinter>;
    serverMint(to: Address, amount: bigint): Promise<ServerMint>;
}
