/* eslint-disable */

export const kycRegistryAbi = [
  {
    "inputs": [],
    "name": "AlreadyRegistered",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "BitNotSet",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CallerNotAdministrator",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CallerNotKeeper",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CallerNotKeeperOrAdministrator",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAccount",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAdministratorTransferTarget",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidKeeper",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidPaginationRange",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "LenderHasFlags",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "LenderNotRegistered",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NoPendingAdministratorTransfer",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotPendingAdministrator",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "OverlappingMasks",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "cancelledPendingAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferCancelled",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousPendingAdministrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "pendingAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferRequested",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousAdministrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "keeper",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "previousFlags",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "newFlags",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "sourceId",
        "type": "uint8"
      }
    ],
    "name": "BankUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "keeper",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "indexed": false,
        "internalType": "uint8",
        "name": "bit",
        "type": "uint8"
      },
      {
        "indexed": false,
        "internalType": "uint40",
        "name": "expiresAt",
        "type": "uint40"
      }
    ],
    "name": "BitExpiryUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "keeper",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      }
    ],
    "name": "KeeperUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "LenderRegistered",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "caller",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "LenderRemoved",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "acceptAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "administrator",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "cancelAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "internalType": "uint8",
        "name": "bit",
        "type": "uint8"
      }
    ],
    "name": "getBitExpiry",
    "outputs": [
      {
        "internalType": "uint40",
        "name": "",
        "type": "uint40"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      }
    ],
    "name": "getExpiringMask",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      }
    ],
    "name": "getFlags",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "getNonZeroBankCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "start",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "end",
        "type": "uint256"
      }
    ],
    "name": "getRegisteredLenders",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "lenders",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getRegisteredLendersCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "internalType": "uint8",
        "name": "bit",
        "type": "uint8"
      }
    ],
    "name": "hasActiveBit",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "internalType": "uint8",
        "name": "bit",
        "type": "uint8"
      }
    ],
    "name": "hasBit",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "keeper",
        "type": "address"
      }
    ],
    "name": "isKeeper",
    "outputs": [
      {
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "isRegistered",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "uint16",
        "name": "bank",
        "type": "uint16"
      },
      {
        "internalType": "uint256",
        "name": "requiredMask",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "forbiddenMask",
        "type": "uint256"
      }
    ],
    "name": "meetsBank",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "components": [
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "requiredMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "forbiddenMask",
            "type": "uint256"
          }
        ],
        "internalType": "struct KYCRegistry.BankPolicy[]",
        "name": "policies",
        "type": "tuple[]"
      }
    ],
    "name": "meetsPolicies",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pendingAdministrator",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address[]",
        "name": "accounts",
        "type": "address[]"
      }
    ],
    "name": "pruneUnverifiedLenders",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "register",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "flags",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankReplacement",
        "name": "input",
        "type": "tuple"
      }
    ],
    "name": "replaceBank",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "flags",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankReplacement[]",
        "name": "inputs",
        "type": "tuple[]"
      }
    ],
    "name": "replaceBanks",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newAdministrator",
        "type": "address"
      }
    ],
    "name": "requestAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint8",
            "name": "bit",
            "type": "uint8"
          },
          {
            "internalType": "uint40",
            "name": "expiresAt",
            "type": "uint40"
          }
        ],
        "internalType": "struct KYCRegistry.BitExpiryInput[]",
        "name": "inputs",
        "type": "tuple[]"
      }
    ],
    "name": "setBitExpiries",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint8",
            "name": "bit",
            "type": "uint8"
          },
          {
            "internalType": "uint40",
            "name": "expiresAt",
            "type": "uint40"
          }
        ],
        "internalType": "struct KYCRegistry.BitExpiryInput",
        "name": "input",
        "type": "tuple"
      }
    ],
    "name": "setBitExpiry",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "keeper",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      }
    ],
    "name": "setKeeper",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "flags",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankReplacement[]",
        "name": "replacements",
        "type": "tuple[]"
      },
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "setMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "clearMask",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankUpdate[]",
        "name": "updates",
        "type": "tuple[]"
      },
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint8",
            "name": "bit",
            "type": "uint8"
          },
          {
            "internalType": "uint40",
            "name": "expiresAt",
            "type": "uint40"
          }
        ],
        "internalType": "struct KYCRegistry.BitExpiryInput[]",
        "name": "expiries",
        "type": "tuple[]"
      }
    ],
    "name": "syncFlags",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "setMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "clearMask",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankUpdate",
        "name": "input",
        "type": "tuple"
      }
    ],
    "name": "updateBank",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "account",
            "type": "address"
          },
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "setMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "clearMask",
            "type": "uint256"
          },
          {
            "internalType": "uint8",
            "name": "sourceId",
            "type": "uint8"
          }
        ],
        "internalType": "struct KYCRegistry.BankUpdate[]",
        "name": "inputs",
        "type": "tuple[]"
      }
    ],
    "name": "updateBanks",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  }
] as const;

export const kycRoleProviderV2Abi = [
  {
    "inputs": [],
    "name": "InvalidFactory",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidPolicy",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidRegistry",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "factory",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "getCredential",
    "outputs": [
      {
        "internalType": "uint32",
        "name": "",
        "type": "uint32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "isPullProvider",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      }
    ],
    "name": "meetsPolicy",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "name",
    "outputs": [
      {
        "internalType": "string",
        "name": "",
        "type": "string"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "policies",
    "outputs": [
      {
        "components": [
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "requiredMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "forbiddenMask",
            "type": "uint256"
          }
        ],
        "internalType": "struct KYCRoleProviderV2.BankPolicy[]",
        "name": "result",
        "type": "tuple[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "registry",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "account",
        "type": "address"
      },
      {
        "internalType": "bytes",
        "name": "",
        "type": "bytes"
      }
    ],
    "name": "validateCredential",
    "outputs": [
      {
        "internalType": "uint32",
        "name": "",
        "type": "uint32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;

export const kycRoleProviderFactoryAbi = [
  {
    "inputs": [],
    "name": "BorrowerUnchanged",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CallerNotAdministrator",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "CallerNotHooksBorrowerOrAdmin",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HooksBorrowerMismatch",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HooksFactoryMismatch",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "HooksNotAuthorized",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InsufficientAllowance",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAdministratorTransferTarget",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidBorrower",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidHooksFactory",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidHooksInstance",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidPaginationRange",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidPolicy",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidRegistry",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidSlotReduction",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MarketAlreadyReclaimed",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MarketHasOutstandingSupply",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MarketIndexOutOfBounds",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "MarketNotClosed",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NoPendingAdministratorTransfer",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NoReentrantCalls",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotPendingAdministrator",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "PolicyAlreadyDeployed",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ProviderAttachmentDisabled",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "SlotReclamationDisabled",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TargetBelowApprovedMarkets",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TargetBelowCurrentMarkets",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TargetCannotBeZero",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "UnknownRoleProvider",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "cancelledPendingAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferCancelled",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousPendingAdministrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "pendingAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferRequested",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousAdministrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "newAdministrator",
        "type": "address"
      }
    ],
    "name": "AdministratorTransferred",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "previousAllowance",
        "type": "uint32"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "newAllowance",
        "type": "uint32"
      }
    ],
    "name": "BorrowerAllowanceUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "market",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "marketIndex",
        "type": "uint256"
      }
    ],
    "name": "ClosedMarketSlotReclaimed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "previousApprovedMarketCount",
        "type": "uint32"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "newApprovedMarketCount",
        "type": "uint32"
      }
    ],
    "name": "HooksAuthorized",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "caller",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "previousBorrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "address",
        "name": "newBorrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "activeSlotsMoved",
        "type": "uint32"
      }
    ],
    "name": "HooksBorrowerMigrated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      }
    ],
    "name": "HooksFactoryUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "provider",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "ProviderAttachmentEnabledUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "provider",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "bytes32",
        "name": "policyHash",
        "type": "bytes32"
      },
      {
        "indexed": false,
        "internalType": "string",
        "name": "name",
        "type": "string"
      },
      {
        "components": [
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "requiredMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "forbiddenMask",
            "type": "uint256"
          }
        ],
        "indexed": false,
        "internalType": "struct KYCRoleProviderFactory.BankPolicy[]",
        "name": "policies",
        "type": "tuple[]"
      }
    ],
    "name": "RoleProviderDeployed",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "administrator",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "SlotReclamationEnabledUpdated",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "previousApprovedMarketCount",
        "type": "uint32"
      },
      {
        "indexed": false,
        "internalType": "uint32",
        "name": "newApprovedMarketCount",
        "type": "uint32"
      }
    ],
    "name": "UnusedSlotsReduced",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "acceptAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "administrator",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "internalType": "uint32",
        "name": "targetApprovedMarketCount",
        "type": "uint32"
      }
    ],
    "name": "authorizeHooks",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "internalType": "uint32",
        "name": "targetApprovedMarketCount",
        "type": "uint32"
      },
      {
        "components": [
          {
            "internalType": "address",
            "name": "hooksInstance",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "marketIndex",
            "type": "uint256"
          }
        ],
        "internalType": "struct KYCRoleProviderFactory.ClosedMarketClaim[]",
        "name": "closedMarketsToReclaim",
        "type": "tuple[]"
      }
    ],
    "name": "authorizeHooks",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      }
    ],
    "name": "borrowerAllowance",
    "outputs": [
      {
        "internalType": "uint32",
        "name": "allowance",
        "type": "uint32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "cancelAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "market",
        "type": "address"
      }
    ],
    "name": "closedMarketReclaimed",
    "outputs": [
      {
        "internalType": "bool",
        "name": "reclaimed",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes",
        "name": "data",
        "type": "bytes"
      }
    ],
    "name": "createRoleProvider",
    "outputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "string",
        "name": "name",
        "type": "string"
      },
      {
        "components": [
          {
            "internalType": "uint16",
            "name": "bank",
            "type": "uint16"
          },
          {
            "internalType": "uint256",
            "name": "requiredMask",
            "type": "uint256"
          },
          {
            "internalType": "uint256",
            "name": "forbiddenMask",
            "type": "uint256"
          }
        ],
        "internalType": "struct KYCRoleProviderFactory.BankPolicy[]",
        "name": "policies",
        "type": "tuple[]"
      }
    ],
    "name": "deployRoleProvider",
    "outputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getApprovedHooksFactories",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "start",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "end",
        "type": "uint256"
      }
    ],
    "name": "getBorrowerAuthorizedHooks",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "hooksInstances",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      }
    ],
    "name": "getBorrowerAuthorizedHooksCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      }
    ],
    "name": "getHooksAuthorization",
    "outputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "hooksFactory",
            "type": "address"
          },
          {
            "internalType": "address",
            "name": "borrower",
            "type": "address"
          },
          {
            "internalType": "uint32",
            "name": "approvedMarketCount",
            "type": "uint32"
          },
          {
            "internalType": "uint32",
            "name": "reclaimedMarketCount",
            "type": "uint32"
          }
        ],
        "internalType": "struct KYCRoleProviderFactory.HooksAuthorization",
        "name": "",
        "type": "tuple"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      }
    ],
    "name": "getHooksOverage",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getRoleProviders",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "start",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "end",
        "type": "uint256"
      }
    ],
    "name": "getRoleProviders",
    "outputs": [
      {
        "internalType": "address[]",
        "name": "providers",
        "type": "address[]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getRoleProvidersCount",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      }
    ],
    "name": "isApprovedHooksFactory",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      }
    ],
    "name": "isHooksAuthorized",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      }
    ],
    "name": "isProviderAttachmentEnabled",
    "outputs": [
      {
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      }
    ],
    "name": "isRoleProvider",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      }
    ],
    "name": "migrateHooksBorrower",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "pendingAdministrator",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bytes32",
        "name": "policyHash",
        "type": "bytes32"
      }
    ],
    "name": "policyProvider",
    "outputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "internalType": "uint256",
        "name": "marketIndex",
        "type": "uint256"
      }
    ],
    "name": "reclaimClosedMarket",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "components": [
          {
            "internalType": "address",
            "name": "hooksInstance",
            "type": "address"
          },
          {
            "internalType": "uint256",
            "name": "marketIndex",
            "type": "uint256"
          }
        ],
        "internalType": "struct KYCRoleProviderFactory.ClosedMarketClaim[]",
        "name": "claims",
        "type": "tuple[]"
      }
    ],
    "name": "reclaimClosedMarkets",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksInstance",
        "type": "address"
      },
      {
        "internalType": "uint32",
        "name": "newApprovedMarketCount",
        "type": "uint32"
      }
    ],
    "name": "reduceUnusedSlots",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "registry",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "newAdministrator",
        "type": "address"
      }
    ],
    "name": "requestAdministratorTransfer",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      },
      {
        "internalType": "uint32",
        "name": "allowance",
        "type": "uint32"
      }
    ],
    "name": "setBorrowerAllowance",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "hooksFactory",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "allowed",
        "type": "bool"
      }
    ],
    "name": "setHooksFactory",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "provider",
        "type": "address"
      },
      {
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "setProviderAttachmentEnabled",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "bool",
        "name": "enabled",
        "type": "bool"
      }
    ],
    "name": "setSlotReclamationEnabled",
    "outputs": [],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "slotReclamationEnabled",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "borrower",
        "type": "address"
      }
    ],
    "name": "usedSlots",
    "outputs": [
      {
        "internalType": "uint32",
        "name": "used",
        "type": "uint32"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  }
] as const;
