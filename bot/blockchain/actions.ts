import { ethers } from 'ethers'
import { config } from '../config'
import { getWallet, getProvider, SWISSTRONIK_ABI, MINTABLE_TOKEN_ABI } from './provider'
import * as fs from 'fs'
import * as path from 'path'

// ==================== DEPLOY CONTRACT ====================

export async function deployContract(message: string = 'Hello Swisstronik!!'): Promise<{
  success: boolean
  contractAddress?: string
  txHash?: string
  error?: string
}> {
  try {
    const wallet = getWallet()

    // Baca artifact dari hardhat compile
    const artifactPath = path.join(__dirname, '../../artifacts/contracts/Hello_swtr.sol/Swisstronik.json')

    if (!fs.existsSync(artifactPath)) {
      return {
        success: false,
        error: 'Contract belum di-compile. Jalankan `npx hardhat compile` terlebih dahulu.',
      }
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'))
    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet)
    const contract = await factory.deploy(message)
    await contract.waitForDeployment()

    const contractAddress = await contract.getAddress()
    const txHash = contract.deploymentTransaction()?.hash || ''

    // Update deployed-address.ts
    const deployedAddressPath = path.join(__dirname, '../../utils/deployed-address.ts')
    const fileContent = `const deployedAddress = '${contractAddress}'\n\nexport default deployedAddress\n`
    fs.writeFileSync(deployedAddressPath, fileContent, { encoding: 'utf8' })

    return { success: true, contractAddress, txHash }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== GET MESSAGE ====================

export async function getMessage(): Promise<{
  success: boolean
  message?: string
  error?: string
}> {
  try {
    const contractAddress = config.deployedContractAddress
    if (!contractAddress) {
      return { success: false, error: 'Contract address belum di-set. Deploy contract dulu atau set DEPLOYED_CONTRACT_ADDRESS di .env' }
    }

    const provider = getProvider()
    const contract = new ethers.Contract(contractAddress, SWISSTRONIK_ABI, provider)
    const message = await contract.getMessage()

    return { success: true, message }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== SET MESSAGE ====================

export async function setMessage(newMessage: string): Promise<{
  success: boolean
  txHash?: string
  error?: string
}> {
  try {
    const contractAddress = config.deployedContractAddress
    if (!contractAddress) {
      return { success: false, error: 'Contract address belum di-set. Deploy contract dulu atau set DEPLOYED_CONTRACT_ADDRESS di .env' }
    }

    const wallet = getWallet()
    const contract = new ethers.Contract(contractAddress, SWISSTRONIK_ABI, wallet)
    const tx = await contract.setMessage(newMessage)
    await tx.wait()

    return { success: true, txHash: tx.hash }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== DEPLOY ERC20 TOKEN ====================

export async function deployToken(
  name: string,
  symbol: string,
  initialSupply: number
): Promise<{
  success: boolean
  contractAddress?: string
  txHash?: string
  error?: string
}> {
  try {
    const wallet = getWallet()

    // Baca artifact dari compile
    const artifactPath = path.join(__dirname, '../../artifacts/contracts/MintableToken.sol/MintableToken.json')

    let artifact: any
    if (fs.existsSync(artifactPath)) {
      artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'))
    } else {
      // Coba compile dulu jika belum ada
      const botContractPath = path.join(__dirname, '../contracts/ERC20Token.sol')
      const targetPath = path.join(__dirname, '../../contracts/MintableToken.sol')

      if (fs.existsSync(botContractPath)) {
        fs.copyFileSync(botContractPath, targetPath)
      }

      return {
        success: false,
        error: 'Contract MintableToken belum di-compile. File sudah dicopy ke contracts/. Jalankan `npx hardhat compile` lalu coba lagi.',
      }
    }

    const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet)
    const contract = await factory.deploy(name, symbol, initialSupply)
    await contract.waitForDeployment()

    const contractAddress = await contract.getAddress()
    const txHash = contract.deploymentTransaction()?.hash || ''

    return { success: true, contractAddress, txHash }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== MINT TOKEN ====================

export async function mintToken(
  tokenAddress: string,
  toAddress: string,
  amount: number
): Promise<{
  success: boolean
  txHash?: string
  error?: string
}> {
  try {
    const wallet = getWallet()
    const contract = new ethers.Contract(tokenAddress, MINTABLE_TOKEN_ABI, wallet)
    const tx = await contract.mint(toAddress, amount)
    await tx.wait()

    return { success: true, txHash: tx.hash }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== GET TOKEN INFO ====================

export async function getTokenInfo(tokenAddress: string): Promise<{
  success: boolean
  name?: string
  symbol?: string
  totalSupply?: string
  decimals?: number
  error?: string
}> {
  try {
    const provider = getProvider()
    const contract = new ethers.Contract(tokenAddress, MINTABLE_TOKEN_ABI, provider)

    const [name, symbol, totalSupply, decimals] = await Promise.all([
      contract.name(),
      contract.symbol(),
      contract.totalSupply(),
      contract.decimals(),
    ])

    return {
      success: true,
      name,
      symbol,
      totalSupply: ethers.formatUnits(totalSupply, decimals),
      decimals: Number(decimals),
    }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}

// ==================== MINING (SEND TX TO SELF) ====================

export async function miningTransaction(count: number = 1): Promise<{
  success: boolean
  txHashes: string[]
  error?: string
}> {
  try {
    const wallet = getWallet()
    const txHashes: string[] = []

    for (let i = 0; i < count; i++) {
      const tx = await wallet.sendTransaction({
        to: wallet.address,
        value: ethers.parseEther('0'),
        data: ethers.toUtf8Bytes(`mining-tx-${Date.now()}-${i}`),
      })
      await tx.wait()
      txHashes.push(tx.hash)
    }

    return { success: true, txHashes }
  } catch (error: any) {
    return { success: false, txHashes: [], error: error.message }
  }
}

// ==================== SEND ETH ====================

export async function sendEth(
  toAddress: string,
  amount: string
): Promise<{
  success: boolean
  txHash?: string
  error?: string
}> {
  try {
    const wallet = getWallet()
    const tx = await wallet.sendTransaction({
      to: toAddress,
      value: ethers.parseEther(amount),
    })
    await tx.wait()

    return { success: true, txHash: tx.hash }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
