// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title GhostRecords
 * @notice On-chain text record storage for ENS-named agents.
 *         Compatible with ENS resolver setText/text interface.
 *         Any agent can store key-value text records under a name hash.
 */
contract GhostRecords {
    // (nameHash => key => value)
    mapping(bytes32 => mapping(string => string)) private _records;

    // Track which keys have been set per name (for enumeration)
    mapping(bytes32 => string[]) private _keys;
    mapping(bytes32 => mapping(string => bool)) private _keyExists;

    // Owner can write to any name; agents can write to their own
    address public owner;
    mapping(bytes32 => address) public nameOwners;

    event TextChanged(bytes32 indexed node, string key, string value);
    event NameRegistered(bytes32 indexed node, string name, address owner);

    constructor() {
        owner = msg.sender;
    }

    modifier canWrite(bytes32 node) {
        require(
            msg.sender == owner || msg.sender == nameOwners[node],
            "Not authorized"
        );
        _;
    }

    /**
     * @notice Register a name so an agent can write to it
     */
    function registerName(string calldata name, address nameOwner) external {
        require(msg.sender == owner, "Only owner");
        bytes32 node = keccak256(abi.encodePacked(name));
        nameOwners[node] = nameOwner;
        emit NameRegistered(node, name, nameOwner);
    }

    /**
     * @notice Set a text record (ENS-compatible interface)
     */
    function setText(bytes32 node, string calldata key, string calldata value) external canWrite(node) {
        _records[node][key] = value;

        if (!_keyExists[node][key]) {
            _keys[node].push(key);
            _keyExists[node][key] = true;
        }

        emit TextChanged(node, key, value);
    }

    /**
     * @notice Set multiple text records in one transaction
     */
    function setTexts(
        bytes32 node,
        string[] calldata keys,
        string[] calldata values
    ) external canWrite(node) {
        require(keys.length == values.length, "Length mismatch");
        for (uint i = 0; i < keys.length; i++) {
            _records[node][keys[i]] = values[i];

            if (!_keyExists[node][keys[i]]) {
                _keys[node].push(keys[i]);
                _keyExists[node][keys[i]] = true;
            }

            emit TextChanged(node, keys[i], values[i]);
        }
    }

    /**
     * @notice Read a text record (ENS-compatible interface)
     */
    function text(bytes32 node, string calldata key) external view returns (string memory) {
        return _records[node][key];
    }

    /**
     * @notice Get all keys that have been set for a name
     */
    function getKeys(bytes32 node) external view returns (string[] memory) {
        return _keys[node];
    }

    /**
     * @notice Get all records for a name (keys + values)
     */
    function getAllRecords(bytes32 node) external view returns (
        string[] memory keys,
        string[] memory values
    ) {
        keys = _keys[node];
        values = new string[](keys.length);
        for (uint i = 0; i < keys.length; i++) {
            values[i] = _records[node][keys[i]];
        }
    }

    /**
     * @notice Transfer contract ownership
     */
    function transferOwnership(address newOwner) external {
        require(msg.sender == owner, "Only owner");
        owner = newOwner;
    }
}
