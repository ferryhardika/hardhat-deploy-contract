import { Telegraf, Context } from 'telegraf'
import { config, validateConfig } from './config'
import { chat, clearHistory } from './ai/agent'
import { getWalletInfo } from './blockchain/provider'

// Validasi config sebelum start
if (!validateConfig()) {
  process.exit(1)
}

const bot = new Telegraf(config.telegramToken)

// ==================== MIDDLEWARE ====================

// Check admin access (jika ADMIN_USER_IDS di-set)
function isAdmin(ctx: Context): boolean {
  if (config.adminUserIds.length === 0) return true // Jika tidak ada admin list, semua bisa akses
  return config.adminUserIds.includes(ctx.from?.id || 0)
}

// ==================== COMMANDS ====================

bot.start(async (ctx) => {
  if (!isAdmin(ctx)) {
    return ctx.reply('⛔ Maaf, kamu tidak memiliki akses ke bot ini.')
  }

  const welcomeMessage = `
🤖 *Selamat datang di AI Blockchain Agent!*

Saya adalah AI assistant yang bisa membantu kamu melakukan operasi blockchain di jaringan Swisstronik Testnet.

🔧 *Yang bisa saya lakukan:*
• Deploy smart contract
• Baca & ubah pesan di contract
• Deploy token ERC20 baru
• Mint token
• Mining (generate transaksi)
• Transfer ETH
• Cek wallet & balance

💬 *Cara pakai:*
Cukup kirim pesan/perintah dalam bahasa Indonesia. Contoh:
- "Deploy contract dengan pesan Hello World"
- "Mint 1000 token ke alamat 0x..."
- "Mining 5 transaksi"
- "Cek balance wallet"

📋 *Commands:*
/start - Menu utama
/wallet - Info wallet
/help - Bantuan
/reset - Reset conversation

🌐 Network: Swisstronik Testnet
⛽ Faucet: https://faucet.testnet.swisstronik.com/
  `

  await ctx.reply(welcomeMessage, { parse_mode: 'Markdown' })
})

bot.command('wallet', async (ctx) => {
  if (!isAdmin(ctx)) return

  try {
    await ctx.reply('🔄 Mengecek info wallet...')
    const info = await getWalletInfo()
    const message = `
💼 *Wallet Info*

📍 Address: \`${info.address}\`
💰 Balance: ${info.balance} ETH
🌐 Network: ${info.network}
    `
    await ctx.reply(message, { parse_mode: 'Markdown' })
  } catch (error: any) {
    await ctx.reply(`❌ Error: ${error.message}`)
  }
})

bot.command('help', async (ctx) => {
  if (!isAdmin(ctx)) return

  const helpMessage = `
📖 *Panduan Penggunaan AI Agent Bot*

*Perintah dasar:*
• "Deploy contract" - Deploy Swisstronik contract
• "Get message" / "Baca pesan" - Baca pesan dari contract
• "Set message [pesan]" - Ubah pesan di contract

*Token:*
• "Buat token [nama] [symbol] [supply]" - Deploy token baru
• "Mint [jumlah] token ke [alamat]" - Mint token

*Mining & Transfer:*
• "Mining [jumlah]" - Mining transaksi (max 10)
• "Kirim [jumlah] ETH ke [alamat]" - Transfer ETH

*Utility:*
• "Cek balance" - Cek saldo wallet
• "Info wallet" - Info lengkap wallet
• "Info token [alamat]" - Info detail token

*Tips:*
- Bicara natural aja, AI akan mengerti maksud kamu
- Pastikan wallet punya cukup balance untuk transaksi
- Gunakan /reset jika bot bingung
  `

  await ctx.reply(helpMessage, { parse_mode: 'Markdown' })
})

bot.command('reset', async (ctx) => {
  if (!isAdmin(ctx)) return

  const userId = ctx.from?.id
  if (userId) {
    clearHistory(userId)
    await ctx.reply('🔄 Conversation direset! Silakan mulai percakapan baru.')
  }
})

// ==================== MESSAGE HANDLER ====================

bot.on('text', async (ctx) => {
  if (!isAdmin(ctx)) {
    return ctx.reply('⛔ Maaf, kamu tidak memiliki akses ke bot ini.')
  }

  const userId = ctx.from?.id
  if (!userId) return

  const userMessage = ctx.message.text

  // Skip jika command
  if (userMessage.startsWith('/')) return

  try {
    // Kirim typing indicator
    await ctx.sendChatAction('typing')

    // Proses pesan dengan AI Agent
    const response = await chat(userId, userMessage)

    // Kirim response (split jika terlalu panjang)
    if (response.length > 4096) {
      const chunks = response.match(/.{1,4096}/gs) || []
      for (const chunk of chunks) {
        await ctx.reply(chunk)
      }
    } else {
      await ctx.reply(response)
    }
  } catch (error: any) {
    console.error('Bot Error:', error)
    await ctx.reply(`❌ Terjadi error: ${error.message}`)
  }
})

// ==================== ERROR HANDLING ====================

bot.catch((err: any, ctx: Context) => {
  console.error('Bot error:', err)
  ctx.reply('❌ Terjadi error internal. Coba lagi nanti.')
})

// ==================== START BOT ====================

console.log('🤖 AI Blockchain Agent Bot starting...')
console.log(`📡 Network: Swisstronik Testnet (Chain ID: ${config.chainId})`)
console.log(`🧠 AI Model: ${config.claudeModel}`)

bot.launch()
  .then(() => {
    console.log('✅ Bot berhasil dijalankan!')
    console.log('📱 Buka Telegram dan cari bot kamu.')
  })
  .catch((err) => {
    console.error('❌ Gagal menjalankan bot:', err.message)
    process.exit(1)
  })

// Graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'))
process.once('SIGTERM', () => bot.stop('SIGTERM'))
