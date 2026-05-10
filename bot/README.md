# 🤖 AI Blockchain Agent - Telegram Bot

Bot Telegram AI Agent yang menggunakan **Claude (Anthropic)** untuk membantu operasi blockchain di jaringan **Swisstronik Testnet**.

## ✨ Fitur

| Fitur | Deskripsi |
|-------|-----------|
| 🚀 Deploy Contract | Deploy smart contract Swisstronik |
| 📨 Get/Set Message | Baca & ubah pesan di contract |
| 🪙 Deploy Token | Buat token ERC20 baru |
| ⛏️ Mint Token | Cetak token ke alamat tertentu |
| ⛏️ Mining | Generate transaksi on-chain |
| 💸 Transfer ETH | Kirim ETH ke alamat lain |
| 💼 Wallet Info | Cek balance & info wallet |

## 🛠️ Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Copy & Isi Environment Variables

```bash
cp .env.example .env
```

Edit file `.env` dan isi:
- `TELEGRAM_BOT_TOKEN` - Dari @BotFather di Telegram
- `ANTHROPIC_API_KEY` - Dari https://console.anthropic.com/
- `PRIVATE_KEY` - Private key wallet (tanpa 0x)

### 3. Compile Contracts

```bash
npm run compile
npm run copy-contract
npm run compile
```

### 4. Jalankan Bot

```bash
npm run bot
```

Untuk development (auto-reload):
```bash
npm run bot:dev
```

## 💬 Cara Pakai

Setelah bot jalan, buka Telegram dan cari bot kamu. Kirim perintah dalam bahasa Indonesia:

```
"Deploy contract dengan pesan Hello World"
"Baca pesan dari contract"
"Buat token bernama MyToken dengan symbol MTK supply 1000"
"Mint 500 token ke alamat 0x..."
"Mining 5 transaksi"
"Cek balance wallet"
"Kirim 0.01 ETH ke 0x..."
```

## 📋 Commands Bot

| Command | Fungsi |
|---------|--------|
| `/start` | Menu utama & info bot |
| `/wallet` | Info wallet (address, balance) |
| `/help` | Panduan penggunaan |
| `/reset` | Reset conversation history |

## 🔒 Access Control

Untuk membatasi akses bot hanya ke user tertentu, isi `ADMIN_USER_IDS` di `.env`:

```
ADMIN_USER_IDS=123456789,987654321
```

Cara cek User ID: kirim pesan ke @userinfobot di Telegram.

## 🏗️ Arsitektur

```
bot/
├── index.ts          # Entry point bot Telegram
├── config.ts         # Konfigurasi & env variables
├── tsconfig.json     # TypeScript config untuk bot
├── ai/
│   └── agent.ts      # Claude AI Agent dengan tool use
├── blockchain/
│   ├── provider.ts   # Ethers.js provider & wallet
│   └── actions.ts    # Semua aksi blockchain
└── contracts/
    └── ERC20Token.sol # Contract MintableToken
```

## ⚠️ Catatan Penting

- Pastikan wallet punya cukup balance SWTR untuk gas fee
- Faucet Swisstronik: https://faucet.testnet.swisstronik.com/
- Jangan share private key ke siapapun
- Bot ini untuk testnet, JANGAN gunakan di mainnet dengan real fund
