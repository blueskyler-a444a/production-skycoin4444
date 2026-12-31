// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title SKYCOIN44
/// @notice Fixed-supply ERC-20 prototype for the SKYCOIN4444 ecosystem.
/// @dev Initial deployment target: Base Sepolia. Not an investment product.
contract SKYCOIN44 is ERC20 {
    uint256 public constant INITIAL_SUPPLY = 100_000_000 ether;

    constructor() ERC20("SKYCOIN44", "SKY44") {
        _mint(msg.sender, INITIAL_SUPPLY);
    }
}
