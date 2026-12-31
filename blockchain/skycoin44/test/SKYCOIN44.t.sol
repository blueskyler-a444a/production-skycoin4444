// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SKYCOIN44} from "../src/SKYCOIN44.sol";

contract SKYCOIN44Test is Test {
    SKYCOIN44 private token;
    address private recipient;
    address private spender;

    function setUp() public {
        token = new SKYCOIN44();
        recipient = makeAddr("recipient");
        spender = makeAddr("spender");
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
        token.transfer(recipient, 125 ether);
        assertEq(token.balanceOf(recipient), 125 ether);
        assertEq(token.balanceOf(address(this)), 99_999_875 ether);
        assertEq(token.totalSupply(), 100_000_000 ether);
    }

    function testZeroValueTransferIsAllowed() public {
        assertTrue(token.transfer(recipient, 0));
        assertEq(token.balanceOf(recipient), 0);
        assertEq(token.totalSupply(), 100_000_000 ether);
    }

    function testInsufficientBalanceTransferReverts() public {
        vm.expectRevert();
        token.transfer(recipient, 100_000_001 ether);
    }

    function testTransferToZeroAddressReverts() public {
        vm.expectRevert();
        token.transfer(address(0), 1 ether);
    }

    function testApproveAndTransferFrom() public {
        token.approve(spender, 50 ether);
        assertEq(token.allowance(address(this), spender), 50 ether);

        vm.prank(spender);
        token.transferFrom(address(this), recipient, 20 ether);

        assertEq(token.balanceOf(recipient), 20 ether);
        assertEq(token.allowance(address(this), spender), 30 ether);
        assertEq(token.totalSupply(), 100_000_000 ether);
    }

    function testTransferFromAboveAllowanceReverts() public {
        token.approve(spender, 10 ether);
        vm.prank(spender);
        vm.expectRevert();
        token.transferFrom(address(this), recipient, 11 ether);
    }

    function testNoPublicMintFunction() public {
        (bool success,) = address(token).call(
            abi.encodeWithSignature("mint(address,uint256)", address(this), 1 ether)
        );
        assertFalse(success, "unexpected public mint function");
        assertEq(token.totalSupply(), 100_000_000 ether);
    }
}
