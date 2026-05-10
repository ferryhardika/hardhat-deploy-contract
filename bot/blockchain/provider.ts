import { ethers } from 'ethers'
import { config } from '../config'

// ABI untuk contract Swisstronik (Hello_swtr.sol)
export const SWISSTRONIK_ABI = [
  'function getMessage() public view returns (string memory)',
  'function setMessage(string memory _message) public',
]

// ABI untuk ERC20 MintableToken
export const MINTABLE_TOKEN_ABI = [
  'constructor(string memory _name, string memory _symbol, uint256 _initialSupply)',
  'function name() public view returns (string)',
  'function symbol() public view returns (string)',
  'function decimals() public view returns (uint8)',
  'function totalSupply() public view returns (uint256)',
  'function balanceOf(address) public view returns (uint256)',
  'function transfer(address to, uint256 amount) public returns (bool)',
  'function approve(address spender, uint256 amount) public returns (bool)',
  'function mint(address to, uint256 amount) public',
  'function owner() public view returns (address)',
  'event Transfer(address indexed from, address indexed to, uint256 value)',
  'event Mint(address indexed to, uint256 amount)',
]

// Bytecode ERC20 MintableToken (akan di-compile)
export const MINTABLE_TOKEN_BYTECODE = '' // Akan diisi setelah compile

export function getProvider(): ethers.JsonRpcProvider {
  return new ethers.JsonRpcProvider(config.rpcUrl)
}

export function getWallet(): ethers.Wallet {
  const provider = getProvider()
  return new ethers.Wallet(config.privateKey, provider)
}

export async function getBalance(address?: string): Promise<string> {
  const provider = getProvider()
  const wallet = getWallet()
  const targetAddress = address || wallet.address
  const balance = await provider.getBalance(targetAddress)
  return ethers.formatEther(balance)
}

export async function getWalletInfo(): Promise<{
  address: string
  balance: string
  network: string
}> {
  const wallet = getWallet()
  const provider = getProvider()
  const balance = await provider.getBalance(wallet.address)
  const network = await provider.getNetwork()

  return {
    address: wallet.address,
    balance: ethers.formatEther(balance),
    network: `Chain ID: ${network.chainId}`,
  }
}
