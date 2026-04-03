// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PayrollBatch is Ownable {
    IERC20 public usdc;

    event PaymentExecuted(
        address indexed recipient,
        uint256 amount,
        string ensSubdomain,
        bytes32 signalId
    );

    event BatchExecuted(
        bytes32 indexed batchId,
        uint256 totalAmount,
        uint256 count
    );

    struct Payment {
        address recipient;
        uint256 amount;
        string ensSubdomain;
        bytes32 signalId;
    }

    constructor(address _usdc) Ownable(msg.sender) {
        usdc = IERC20(_usdc);
    }

    function executeBatch(
        bytes32 batchId,
        Payment[] calldata payments
    ) external onlyOwner {
        uint256 total = 0;
        for (uint256 i = 0; i < payments.length; i++) {
            require(
                usdc.transferFrom(msg.sender, payments[i].recipient, payments[i].amount),
                "Transfer failed"
            );
            total += payments[i].amount;
            emit PaymentExecuted(
                payments[i].recipient,
                payments[i].amount,
                payments[i].ensSubdomain,
                payments[i].signalId
            );
        }
        emit BatchExecuted(batchId, total, payments.length);
    }

    function executeSingle(
        address recipient,
        uint256 amount,
        string calldata ensSubdomain,
        bytes32 signalId
    ) external onlyOwner {
        require(
            usdc.transferFrom(msg.sender, recipient, amount),
            "Transfer failed"
        );
        emit PaymentExecuted(recipient, amount, ensSubdomain, signalId);
    }
}
