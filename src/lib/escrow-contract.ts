/**
 * Frontend integration for SimpleEscrow smart contract
 */

import { Address, parseUnits, formatUnits } from 'viem';
import { useWriteContract, useReadContract, useWaitForTransactionReceipt } from 'wagmi';

// Contract ABI (simplified - full ABI would be generated from compilation)
export const ESCROW_ABI = [
  {
    name: 'createContract',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: '_freelancer', type: 'address' },
      { name: '_paymentToken', type: 'address' },
      { name: '_totalAmount', type: 'uint256' },
      { name: '_milestoneAmounts', type: 'uint256[]' },
      { name: '_milestoneDescriptions', type: 'string[]' },
      { name: '_milestoneDeadlines', type: 'uint256[]' },
      { name: '_ipfsHash', type: 'string' }
    ],
    outputs: [{ type: 'uint256' }]
  },
  {
    name: 'depositFunds',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'contractId', type: 'uint256' }],
    outputs: []
  },
  {
    name: 'approveMilestone',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'contractId', type: 'uint256' },
      { name: 'milestoneIndex', type: 'uint256' }
    ],
    outputs: []
  },
  {
    name: 'openDispute',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'contractId', type: 'uint256' }],
    outputs: []
  },
  {
    name: 'getContract',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'contractId', type: 'uint256' }],
    outputs: [
      { name: 'client', type: 'address' },
      { name: 'freelancer', type: 'address' },
      { name: 'paymentToken', type: 'address' },
      { name: 'totalAmount', type: 'uint256' },
      { name: 'releasedAmount', type: 'uint256' },
      { name: 'status', type: 'uint8' },
      { name: 'createdAt', type: 'uint256' },
      { name: 'ipfsHash', type: 'string' }
    ]
  },
  {
    name: 'getMilestone',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'contractId', type: 'uint256' },
      { name: 'milestoneIndex', type: 'uint256' }
    ],
    outputs: [
      { name: 'amount', type: 'uint256' },
      { name: 'description', type: 'string' },
      { name: 'deadline', type: 'uint256' },
      { name: 'status', type: 'uint8' },
      { name: 'approvedAt', type: 'uint256' }
    ]
  }
] as const;

// ERC20 ABI for token operations
export const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ type: 'uint256' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ type: 'uint256' }]
  }
] as const;

// Contract addresses (deployed addresses - update after deployment)
export const CONTRACT_ADDRESSES = {
  // Mainnet
  1: {
    escrow: '0x0000000000000000000000000000000000000000' as Address,
    usdc: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' as Address,
    usdt: '0xdAC17F958D2ee523a2206206994597C13D831ec7' as Address,
    dai: '0x6B175474E89094C44Da98b954EedeAC495271d0F' as Address
  },
  // Polygon
  137: {
    escrow: '0x0000000000000000000000000000000000000000' as Address,
    usdc: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174' as Address,
    usdt: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F' as Address,
    dai: '0x8f3Cf7ad23Cd3CaDbD9735AFf958023239c6A063' as Address
  },
  // Arbitrum
  42161: {
    escrow: '0x0000000000000000000000000000000000000000' as Address,
    usdc: '0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8' as Address,
    usdt: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9' as Address,
    dai: '0xDA10009cBd5D07dd0CeCc66161FC93D7c9000da1' as Address
  },
  // Sepolia (testnet)
  11155111: {
    escrow: '0x0000000000000000000000000000000000000000' as Address,
    usdc: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' as Address, // Mock USDC
    usdt: '0x0000000000000000000000000000000000000000' as Address,
    dai: '0x0000000000000000000000000000000000000000' as Address
  }
} as const;

// Contract status enum
export enum ContractStatus {
  Pending = 0,
  Active = 1,
  Completed = 2,
  Cancelled = 3,
  Disputed = 4
}

export enum MilestoneStatus {
  Pending = 0,
  Approved = 1,
  Disputed = 2
}

// Types
export interface MilestoneData {
  amount: string; // in USDC
  description: string;
  deadline: Date;
}

export interface CreateContractParams {
  freelancerAddress: Address;
  paymentToken: Address;
  totalAmount: string; // in USDC
  milestones: MilestoneData[];
  ipfsHash: string;
}

export interface EscrowContract {
  id: bigint;
  client: Address;
  freelancer: Address;
  paymentToken: Address;
  totalAmount: bigint;
  releasedAmount: bigint;
  status: ContractStatus;
  createdAt: bigint;
  ipfsHash: string;
}

export interface Milestone {
  amount: bigint;
  description: string;
  deadline: bigint;
  status: MilestoneStatus;
  approvedAt: bigint;
}

// Helper functions
export function parseUSDC(amount: string): bigint {
  return parseUnits(amount, 6); // USDC has 6 decimals
}

export function formatUSDC(amount: bigint): string {
  return formatUnits(amount, 6);
}

export function getEscrowAddress(chainId: number): Address {
  const addresses = CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES];
  if (!addresses) throw new Error(`Chain ${chainId} not supported`);
  return addresses.escrow;
}

export function getUSDCAddress(chainId: number): Address {
  const addresses = CONTRACT_ADDRESSES[chainId as keyof typeof CONTRACT_ADDRESSES];
  if (!addresses) throw new Error(`Chain ${chainId} not supported`);
  return addresses.usdc;
}

// React hooks for contract interactions
export function useCreateEscrowContract() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const createContract = async (
    params: CreateContractParams,
    chainId: number
  ) => {
    const escrowAddress = getEscrowAddress(chainId);
    
    const milestoneAmounts = params.milestones.map(m => parseUSDC(m.amount));
    const milestoneDescriptions = params.milestones.map(m => m.description);
    const milestoneDeadlines = params.milestones.map(m => 
      BigInt(Math.floor(m.deadline.getTime() / 1000))
    );

    writeContract({
      address: escrowAddress,
      abi: ESCROW_ABI,
      functionName: 'createContract',
      args: [
        params.freelancerAddress,
        params.paymentToken,
        parseUSDC(params.totalAmount),
        milestoneAmounts,
        milestoneDescriptions,
        milestoneDeadlines,
        params.ipfsHash
      ]
    });
  };

  return {
    createContract,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash
  };
}

export function useApproveToken() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const approve = async (
    tokenAddress: Address,
    spenderAddress: Address,
    amount: string
  ) => {
    writeContract({
      address: tokenAddress,
      abi: ERC20_ABI,
      functionName: 'approve',
      args: [spenderAddress, parseUSDC(amount)]
    });
  };

  return {
    approve,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash
  };
}

export function useDepositFunds() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const deposit = async (contractId: bigint, chainId: number) => {
    const escrowAddress = getEscrowAddress(chainId);

    writeContract({
      address: escrowAddress,
      abi: ESCROW_ABI,
      functionName: 'depositFunds',
      args: [contractId]
    });
  };

  return {
    deposit,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash
  };
}

export function useApproveMilestone() {
  const { writeContract, data: hash, isPending, error } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const approve = async (
    contractId: bigint,
    milestoneIndex: bigint,
    chainId: number
  ) => {
    const escrowAddress = getEscrowAddress(chainId);

    writeContract({
      address: escrowAddress,
      abi: ESCROW_ABI,
      functionName: 'approveMilestone',
      args: [contractId, milestoneIndex]
    });
  };

  return {
    approve,
    isPending: isPending || isConfirming,
    isSuccess,
    error,
    hash
  };
}

export function useGetEscrowContract(contractId: bigint, chainId: number) {
  const escrowAddress = getEscrowAddress(chainId);

  const { data, isError, isLoading, refetch } = useReadContract({
    address: escrowAddress,
    abi: ESCROW_ABI,
    functionName: 'getContract',
    args: [contractId]
  });

  if (!data) return { contract: null, isLoading, isError, refetch };

  const contract: EscrowContract = {
    id: contractId,
    client: data[0],
    freelancer: data[1],
    paymentToken: data[2],
    totalAmount: data[3],
    releasedAmount: data[4],
    status: data[5] as ContractStatus,
    createdAt: data[6],
    ipfsHash: data[7]
  };

  return { contract, isLoading, isError, refetch };
}

export function useGetMilestone(
  contractId: bigint,
  milestoneIndex: bigint,
  chainId: number
) {
  const escrowAddress = getEscrowAddress(chainId);

  const { data, isError, isLoading, refetch } = useReadContract({
    address: escrowAddress,
    abi: ESCROW_ABI,
    functionName: 'getMilestone',
    args: [contractId, milestoneIndex]
  });

  if (!data) return { milestone: null, isLoading, isError, refetch };

  const milestone: Milestone = {
    amount: data[0],
    description: data[1],
    deadline: data[2],
    status: data[3] as MilestoneStatus,
    approvedAt: data[4]
  };

  return { milestone, isLoading, isError, refetch };
}

export function useTokenBalance(
  tokenAddress: Address,
  userAddress: Address | undefined
) {
  const { data, isError, isLoading, refetch } = useReadContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: userAddress ? [userAddress] : undefined,
    query: {
      enabled: !!userAddress
    }
  });

  return {
    balance: data ? formatUSDC(data) : '0',
    isLoading,
    isError,
    refetch
  };
}

export function useTokenAllowance(
  tokenAddress: Address,
  ownerAddress: Address | undefined,
  spenderAddress: Address,
  chainId: number
) {
  const { data, isError, isLoading, refetch } = useReadContract({
    address: tokenAddress,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: ownerAddress ? [ownerAddress, spenderAddress] : undefined,
    query: {
      enabled: !!ownerAddress
    }
  });

  return {
    allowance: data ? formatUSDC(data) : '0',
    isLoading,
    isError,
    refetch
  };
}
