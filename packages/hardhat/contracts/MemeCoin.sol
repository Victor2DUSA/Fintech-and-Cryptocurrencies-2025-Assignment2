//Do not change the solidity version as it negatively impacts submission grading
pragma solidity ^0.7.0;
// SPDX-License-Identifier: MIT

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract MemeCoin is ERC20, Ownable {
    uint8 constant _decimals = 18;

    event PoolCreated(address tk, address pool, uint160 sqrtPriceX96);

    // Total supply of 1000 tokens with 18 decimal places
    uint256 private _totalSupply = 1000 * 10 ** 18;

    constructor() ERC20("Meme Coin", "MC") {
        // Mint the total supply to the owner (msg.sender)
        _mint(msg.sender, _totalSupply);
    }
}
