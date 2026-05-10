import Anthropic from '@anthropic-ai/sdk'
import { config } from '../config'
import * as actions from '../blockchain/actions'
import { getWalletInfo, getBalance } from '../blockchain/provider'

const anthropic = new Anthropic({
  apiKey: config.anthropicApiKey,
})

// Definisi tools yang bisa digunakan AI
const tools: Anthropic.Tool[] = [
  {
    name: 'deploy_contract',
    description: 'Deploy smart contract Swisstronik ke blockchain. Contract ini memiliki fungsi getMessage dan setMessage.',
    input_schema: {
      type: 'object' as const,
      properties: {
        message: {
          type: 'string',
          description: 'Pesan awal yang akan disimpan di contract (default: "Hello Swisstronik!!")',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_message',
    description: 'Membaca pesan yang tersimpan di smart contract yang sudah di-deploy.',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'set_message',
    description: 'Mengubah/set pesan baru ke smart contract yang sudah di-deploy.',
    input_schema: {
      type: 'object' as const,
      properties: {
        message: {
          type: 'string',
          description: 'Pesan baru yang ingin disimpan ke contract',
        },
      },
      required: ['message'],
    },
  },
  {
    name: 'deploy_token',
    description: 'Deploy token ERC20 baru yang bisa di-mint. Membuat token baru di blockchain.',
    input_schema: {
      type: 'object' as const,
      properties: {
        name: {
          type: 'string',
          description: 'Nama token (contoh: "My Token")',
        },
        symbol: {
          type: 'string',
          description: 'Symbol token (contoh: "MTK")',
        },
        initialSupply: {
          type: 'number',
          description: 'Jumlah supply awal token (dalam unit, akan dikalikan 10^18)',
        },
      },
      required: ['name', 'symbol', 'initialSupply'],
    },
  },
  {
    name: 'mint_token',
    description: 'Mint (cetak) token ERC20 baru ke alamat tertentu. Hanya owner yang bisa mint.',
    input_schema: {
      type: 'object' as const,
      properties: {
        tokenAddress: {
          type: 'string',
          description: 'Alamat contract token ERC20',
        },
        toAddress: {
          type: 'string',
          description: 'Alamat tujuan yang akan menerima token',
        },
        amount: {
          type: 'number',
          description: 'Jumlah token yang ingin di-mint',
        },
      },
      required: ['tokenAddress', 'toAddress', 'amount'],
    },
  },
  {
    name: 'mining',
    description: 'Melakukan mining transaction (mengirim transaksi kosong ke diri sendiri untuk generate aktivitas on-chain).',
    input_schema: {
      type: 'object' as const,
      properties: {
        count: {
          type: 'number',
          description: 'Jumlah transaksi mining yang ingin dilakukan (default: 1, max: 10)',
        },
      },
      required: [],
    },
  },
  {
    name: 'get_wallet_info',
    description: 'Mendapatkan informasi wallet (alamat, balance, network).',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'get_balance',
    description: 'Mengecek saldo/balance dari sebuah alamat wallet.',
    input_schema: {
      type: 'object' as const,
      properties: {
        address: {
          type: 'string',
          description: 'Alamat wallet yang ingin dicek balance-nya (opsional, default: wallet sendiri)',
        },
      },
      required: [],
    },
  },
  {
    name: 'send_eth',
    description: 'Mengirim ETH/native token ke alamat lain.',
    input_schema: {
      type: 'object' as const,
      properties: {
        toAddress: {
          type: 'string',
          description: 'Alamat tujuan pengiriman',
        },
        amount: {
          type: 'string',
          description: 'Jumlah ETH yang dikirim (contoh: "0.01")',
        },
      },
      required: ['toAddress', 'amount'],
    },
  },
  {
    name: 'get_token_info',
    description: 'Mendapatkan informasi detail sebuah token ERC20 (nama, symbol, supply, decimals).',
    input_schema: {
      type: 'object' as const,
      properties: {
        tokenAddress: {
          type: 'string',
          description: 'Alamat contract token ERC20',
        },
      },
      required: ['tokenAddress'],
    },
  },
]

// Eksekusi tool berdasarkan nama
async function executeTool(toolName: string, toolInput: any): Promise<string> {
  try {
    switch (toolName) {
      case 'deploy_contract': {
        const result = await actions.deployContract(toolInput.message || 'Hello Swisstronik!!')
        if (result.success) {
          return `✅ Contract berhasil di-deploy!\n📍 Address: ${result.contractAddress}\n🔗 TX Hash: ${result.txHash}`
        }
        return `❌ Gagal deploy: ${result.error}`
      }

      case 'get_message': {
        const result = await actions.getMessage()
        if (result.success) {
          return `📨 Pesan di contract: "${result.message}"`
        }
        return `❌ Gagal baca pesan: ${result.error}`
      }

      case 'set_message': {
        const result = await actions.setMessage(toolInput.message)
        if (result.success) {
          return `✅ Pesan berhasil diubah!\n🔗 TX Hash: ${result.txHash}`
        }
        return `❌ Gagal set pesan: ${result.error}`
      }

      case 'deploy_token': {
        const result = await actions.deployToken(toolInput.name, toolInput.symbol, toolInput.initialSupply)
        if (result.success) {
          return `✅ Token berhasil di-deploy!\n🪙 ${toolInput.name} (${toolInput.symbol})\n📍 Address: ${result.contractAddress}\n💰 Initial Supply: ${toolInput.initialSupply}\n🔗 TX Hash: ${result.txHash}`
        }
        return `❌ Gagal deploy token: ${result.error}`
      }

      case 'mint_token': {
        const result = await actions.mintToken(toolInput.tokenAddress, toolInput.toAddress, toolInput.amount)
        if (result.success) {
          return `✅ Berhasil mint ${toolInput.amount} token!\n📍 To: ${toolInput.toAddress}\n🔗 TX Hash: ${result.txHash}`
        }
        return `❌ Gagal mint: ${result.error}`
      }

      case 'mining': {
        const count = Math.min(toolInput.count || 1, 10)
        const result = await actions.miningTransaction(count)
        if (result.success) {
          const hashes = result.txHashes.map((h, i) => `  ${i + 1}. ${h}`).join('\n')
          return `⛏️ Mining berhasil! ${count} transaksi:\n${hashes}`
        }
        return `❌ Mining gagal: ${result.error}`
      }

      case 'get_wallet_info': {
        const info = await getWalletInfo()
        return `💼 Wallet Info:\n📍 Address: ${info.address}\n💰 Balance: ${info.balance} ETH\n🌐 Network: ${info.network}`
      }

      case 'get_balance': {
        const balance = await getBalance(toolInput.address)
        const addr = toolInput.address || 'wallet sendiri'
        return `💰 Balance ${addr}: ${balance} ETH`
      }

      case 'send_eth': {
        const result = await actions.sendEth(toolInput.toAddress, toolInput.amount)
        if (result.success) {
          return `✅ Berhasil kirim ${toolInput.amount} ETH ke ${toolInput.toAddress}\n🔗 TX Hash: ${result.txHash}`
        }
        return `❌ Gagal kirim: ${result.error}`
      }

      case 'get_token_info': {
        const result = await actions.getTokenInfo(toolInput.tokenAddress)
        if (result.success) {
          return `🪙 Token Info:\n📛 Nama: ${result.name}\n🏷️ Symbol: ${result.symbol}\n💰 Total Supply: ${result.totalSupply}\n🔢 Decimals: ${result.decimals}`
        }
        return `❌ Gagal baca token: ${result.error}`
      }

      default:
        return `❌ Tool "${toolName}" tidak dikenali.`
    }
  } catch (error: any) {
    return `❌ Error eksekusi ${toolName}: ${error.message}`
  }
}

// Conversation history per user
const conversations: Map<number, Anthropic.MessageParam[]> = new Map()

const SYSTEM_PROMPT = `Kamu adalah AI Agent blockchain assistant yang berkomunikasi dalam Bahasa Indonesia.
Kamu bisa membantu user melakukan berbagai operasi blockchain di jaringan Swisstronik Testnet:

1. **Deploy Contract** - Deploy smart contract Swisstronik (getMessage/setMessage)
2. **Interaksi Contract** - Baca dan ubah pesan di smart contract
3. **Deploy Token** - Buat token ERC20 baru yang bisa di-mint
4. **Mint Token** - Cetak token baru ke alamat tertentu
5. **Mining** - Lakukan transaksi mining untuk generate aktivitas on-chain
6. **Transfer** - Kirim ETH ke alamat lain
7. **Info Wallet** - Cek balance dan info wallet

ATURAN:
- Selalu jawab dalam Bahasa Indonesia yang ramah dan informatif
- Jelaskan apa yang akan kamu lakukan sebelum mengeksekusi aksi blockchain
- Berikan informasi lengkap tentang hasil transaksi (address, tx hash, dll)
- Jika user minta mining, batasi maksimal 10 transaksi sekaligus
- Peringatkan user jika balance kurang untuk transaksi
- Kamu TIDAK boleh mengirim private key atau informasi sensitif wallet ke user

CATATAN TEKNIS:
- Network: Swisstronik Testnet (Chain ID: 1291)
- RPC: https://json-rpc.testnet.swisstronik.com/
- Faucet: https://faucet.testnet.swisstronik.com/`

export async function chat(userId: number, userMessage: string): Promise<string> {
  // Ambil conversation history
  let history = conversations.get(userId) || []

  // Tambah pesan user
  history.push({ role: 'user', content: userMessage })

  // Batasi history (keep last 20 messages)
  if (history.length > 20) {
    history = history.slice(-20)
  }

  try {
    let response = await anthropic.messages.create({
      model: config.claudeModel,
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      tools,
      messages: history,
    })

    // Loop untuk handle tool use
    let finalResponse = ''
    let attempts = 0
    const maxAttempts = 5

    while (response.stop_reason === 'tool_use' && attempts < maxAttempts) {
      attempts++

      // Collect all tool uses from the response
      const toolUseBlocks = response.content.filter(
        (block): block is Anthropic.ContentBlockParam & { type: 'tool_use'; id: string; name: string; input: any } =>
          block.type === 'tool_use'
      )

      // Add assistant response to history
      history.push({ role: 'assistant', content: response.content as Anthropic.ContentBlockParam[] })

      // Execute all tools and collect results
      const toolResults: Anthropic.ToolResultBlockParam[] = []
      for (const toolBlock of toolUseBlocks) {
        const toolResult = await executeTool(toolBlock.name, toolBlock.input)
        toolResults.push({
          type: 'tool_result',
          tool_use_id: toolBlock.id,
          content: toolResult,
        })
      }

      // Add tool results to history
      history.push({ role: 'user', content: toolResults })

      // Get next response from Claude
      response = await anthropic.messages.create({
        model: config.claudeModel,
        max_tokens: 2048,
        system: SYSTEM_PROMPT,
        tools,
        messages: history,
      })
    }

    // Extract text from final response
    for (const block of response.content) {
      if (block.type === 'text') {
        finalResponse += block.text
      }
    }

    // Save assistant response to history
    history.push({ role: 'assistant', content: response.content as Anthropic.ContentBlockParam[] })
    conversations.set(userId, history)

    return finalResponse || '🤔 Maaf, saya tidak bisa memberikan respons saat ini.'
  } catch (error: any) {
    console.error('AI Agent Error:', error)
    if (error.message?.includes('api_key')) {
      return '❌ API Key Anthropic tidak valid. Periksa konfigurasi ANTHROPIC_API_KEY.'
    }
    return `❌ Error AI Agent: ${error.message}`
  }
}

export function clearHistory(userId: number): void {
  conversations.delete(userId)
}
