import dotenv from 'dotenv'
dotenv.config()

export const config = {
  // Telegram Bot Token dari @BotFather
  telegramToken: process.env.TELEGRAM_BOT_TOKEN || '',

  // Anthropic API Key untuk Claude
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',

  // Claude Model
  claudeModel: process.env.CLAUDE_MODEL || 'claude-sonnet-4-20250514',

  // Blockchain Config
  rpcUrl: process.env.RPC_URL || 'https://json-rpc.testnet.swisstronik.com/',
  privateKey: process.env.PRIVATE_KEY || '',
  chainId: parseInt(process.env.CHAIN_ID || '1291'),

  // Contract
  deployedContractAddress: process.env.DEPLOYED_CONTRACT_ADDRESS || '',

  // Admin Telegram User ID (opsional, untuk restrict akses)
  adminUserIds: process.env.ADMIN_USER_IDS?.split(',').map(id => parseInt(id.trim())) || [],
}

export function validateConfig(): boolean {
  const required = ['telegramToken', 'anthropicApiKey', 'privateKey'] as const
  const missing = required.filter(key => !config[key])

  if (missing.length > 0) {
    console.error(`❌ Missing required config: ${missing.join(', ')}`)
    console.error('Pastikan file .env sudah diisi dengan benar.')
    return false
  }
  return true
}
