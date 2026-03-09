import { Address, AddressMap, ExtendedAddressMap, SchnorrSignature } from '@btc-vision/transaction';
import { CallResult, OPNetEvent, IOP_NETContract } from 'opnet';

// ------------------------------------------------------------------
// Event Definitions
// ------------------------------------------------------------------

// ------------------------------------------------------------------
// Call Results
// ------------------------------------------------------------------

/**
 * @description Represents the result of the setSatToken function call.
 */
export type SetSatToken = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the setServer function call.
 */
export type SetServer = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the convert function call.
 */
export type Convert = CallResult<
    {
        success: boolean;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the getTotalConverted function call.
 */
export type GetTotalConverted = CallResult<
    {
        totalConverted: bigint;
    },
    OPNetEvent<never>[]
>;

/**
 * @description Represents the result of the getRemaining function call.
 */
export type GetRemaining = CallResult<
    {
        remaining: bigint;
    },
    OPNetEvent<never>[]
>;

// ------------------------------------------------------------------
// ITokenConverter
// ------------------------------------------------------------------
export interface ITokenConverter extends IOP_NETContract {
    setSatToken(tokenAddr: Address): Promise<SetSatToken>;
    setServer(serverAddr: Address): Promise<SetServer>;
    convert(to: Address, amount: bigint): Promise<Convert>;
    getTotalConverted(): Promise<GetTotalConverted>;
    getRemaining(): Promise<GetRemaining>;
}
