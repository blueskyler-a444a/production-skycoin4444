// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {StdInvariant} from "forge-std/StdInvariant.sol";
import {SKYCOIN44} from "../src/SKYCOIN44.sol";

/// @dev A holder actor that can only move its own SKY44 balance.
contract SKYCOIN44Actor {
    function transferTo(SKYCOIN44 token, address recipient, uint256 amount) external {
        token.transfer(recipient, amount);
    }
}

/// @dev Restricts fuzzed calls to transfers among a closed set of tracked holders.
contract SKYCOIN44TransferHandler {
    SKYCOIN44 public immutable token;
    SKYCOIN44Actor[4] public actors;

    constructor(SKYCOIN44 token_) {
        token = token_;
        for (uint256 i; i < actors.length; ++i) {
            actors[i] = new SKYCOIN44Actor();
        }
    }

    function distribute(uint256 actorSeed, uint256 amount) external {
        SKYCOIN44Actor actor = actors[actorSeed % actors.length];
        uint256 poolBalance = token.balanceOf(address(this));
        if (poolBalance == 0) return;
        actor.transferTo(token, address(actor), 0); // Exercise the actor's ERC-20 call path.
        token.transfer(address(actor), amount % (poolBalance + 1));
    }

    function moveBetweenActors(uint256 fromSeed, uint256 toSeed, uint256 amount) external {
        uint256 fromIndex = fromSeed % actors.length;
        uint256 toIndex = toSeed % actors.length;
        if (fromIndex == toIndex) return;

        SKYCOIN44Actor from = actors[fromIndex];
        SKYCOIN44Actor to = actors[toIndex];
        uint256 balance = token.balanceOf(address(from));
        if (balance == 0) return;
        from.transferTo(token, address(to), amount % (balance + 1));
    }

    function returnToPool(uint256 actorSeed, uint256 amount) external {
        SKYCOIN44Actor actor = actors[actorSeed % actors.length];
        uint256 balance = token.balanceOf(address(actor));
        if (balance == 0) return;
        actor.transferTo(token, address(this), amount % (balance + 1));
    }

    function actorBalance(uint256 index) external view returns (uint256) {
        return token.balanceOf(address(actors[index]));
    }
}

contract SKYCOIN44SupplyInvariantTest is Test, StdInvariant {
    SKYCOIN44 private token;
    SKYCOIN44TransferHandler private handler;

    function setUp() public {
        token = new SKYCOIN44();
        handler = new SKYCOIN44TransferHandler(token);
        token.transfer(address(handler), token.totalSupply());
        targetContract(address(handler));
    }

    /// @notice Transfers among the tracked holders must never create or destroy supply.
    function invariant_totalSupplyEqualsTrackedHolderBalances() public view {
        uint256 trackedBalances = token.balanceOf(address(handler));
        for (uint256 i; i < 4; ++i) {
            trackedBalances += handler.actorBalance(i);
        }
        assertEq(token.totalSupply(), trackedBalances);
        assertEq(token.totalSupply(), 100_000_000 ether);
    }
}
