// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SKYCOIN44} from "../src/SKYCOIN44.sol";

contract SKYCOIN44Test is Test {
    SKYCOIN44 private token;

    function setUp() public {
        token = new SKYCOIN44();
    }

    function testMetadata() public view {
        assertEq(token.name(), "SKYCOIN44");
        assertEq(token.symbol(), "SKY44");
        assertEq(token.decimals(), 18);
    }

    function testInitialSupplyIsOneHundredMillion() public view {
        assertEq(token.totalSupply(), 100_000_000 ether);
    }

    function testEntireInitialSupplyGoesToDeployer() public view {
        assertEq(token.balanceOf(address(this)), 100_000_000 ether);
    }

    function testTransfersWork() public {
        address recipient = makeAddr("recipient");
        token.transfer(recipient, 125 ether);
        assertEq(token.balanceOf(recipient), 125 ether);
        assertEq(token.balanceOf(address(this)), 99_999_875 ether);
    }

    function testNoPublicMintFunction() public {
        (bool success,) = address(token).call(
            abi.encodeWithSignature("mint(address,uint256)", address(this), 1 ether)
        );
        assertFalse(success, "unexpected public mint function");
        assertEq(token.totalSupply(), 100_000_000 ether);
    }
}
