# Merkle Token Claim App

A React application for claiming ERC-20 tokens via Merkle proof verification, with Privy authentication and Vercel deployment support.

## Features

- 🔐 **Privy Integration** - Multiple login methods (wallet, email, social)
- 🌐 **Multi-chain Support** - Ethereum, Sepolia, Base, Base Sepolia
- ✨ **Beautiful UI** - Animated, responsive design with dark theme
- ⏱️ **Countdown Timer** - Visual countdown for claim windows
- 🔒 **Merkle Verification** - Secure on-chain proof verification

## Quick Start

### 1. Clone and Install

```bash
git clone <your-repo>
cd merkle-claim-app
npm install
```

### 2. Configure Environment

Copy the example environment file and add your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```
VITE_PRIVY_APP_ID=your-privy-app-id
VITE_WALLETCONNECT_PROJECT_ID=your-walletconnect-id
```

**Get your Privy App ID:**
1. Go to [Privy Dashboard](https://dashboard.privy.io)
2. Create a new app or select existing
3. Copy the App ID

### 3. Configure Contracts

Edit `src/config/contracts.js` to add your deployed contract addresses:

```javascript
export const CONTRACT_ADDRESSES = {
  11155111: { // Sepolia
    merkleClaim: '0xYourContractAddress',
    token: '0xYourTokenAddress',
  },
  // Add other chains as needed
};
```

### 4. Set Up Allocations

In production, you'll want to fetch allocations from an API. For testing, edit the `DEMO_ALLOCATIONS` in `src/components/ClaimCard.jsx`:

```javascript
const DEMO_ALLOCATIONS = {
  '0xYourWalletAddress': {
    amount: 1000000000000000000000n, // Amount in wei
    proof: ['0x...', '0x...'], // Merkle proof
  },
};
```

### 5. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:5173`

## Deployment to Vercel

### Option 1: Vercel CLI

```bash
npm i -g vercel
vercel
```

### Option 2: GitHub Integration

1. Push code to GitHub
2. Go to [Vercel](https://vercel.com)
3. Import your repository
4. Add environment variables:
   - `VITE_PRIVY_APP_ID`
   - `VITE_WALLETCONNECT_PROJECT_ID`
5. Deploy

### Configure Privy for Production

In your Privy Dashboard:
1. Add your Vercel domain to "Allowed Origins"
2. Configure login methods as needed
3. Set up embedded wallet preferences

## Project Structure

```
merkle-claim-app/
├── src/
│   ├── components/
│   │   ├── AnimatedBackground.jsx  # Animated gradient background
│   │   ├── ClaimCard.jsx           # Main claim UI component
│   │   ├── CountdownTimer.jsx      # Countdown display
│   │   ├── Header.jsx              # Navigation header
│   │   └── Stats.jsx               # Statistics display
│   ├── config/
│   │   ├── contracts.js            # Contract ABIs and addresses
│   │   └── privy.js                # Privy configuration
│   ├── hooks/
│   │   └── useMerkleClaim.js       # Contract interaction hook
│   ├── utils/
│   │   └── merkle.js               # Merkle tree utilities
│   ├── App.jsx                     # Main app component
│   ├── main.jsx                    # Entry point with providers
│   └── index.css                   # Global styles
├── vercel.json                     # Vercel configuration
├── tailwind.config.js              # Tailwind configuration
└── vite.config.js                  # Vite configuration
```

## Contract Setup

Deploy the `ERC20MerkleClaim` contract with:

1. Token address
2. Funding wallet address (must approve contract to spend tokens)
3. Merkle root (generate from allocations list)
4. Start time (Unix timestamp)
5. End time (Unix timestamp)

### Generate Merkle Tree

```javascript
import { buildMerkleTree } from './src/utils/merkle';

const claims = [
  { address: '0x...', amount: 1000000000000000000000n },
  { address: '0x...', amount: 500000000000000000000n },
  // ...
];

const { root, proofs } = buildMerkleTree(claims);
console.log('Merkle Root:', root);
// Store proofs in your database/API
```

## Customization

### Styling

- Edit `tailwind.config.js` for colors and fonts
- Modify `src/index.css` for custom animations
- Update component styles as needed

### Chains

Add/remove supported chains in:
- `src/config/privy.js` - `SUPPORTED_CHAINS` and `CHAIN_INFO`
- `src/config/contracts.js` - `CONTRACT_ADDRESSES`
- `src/hooks/useMerkleClaim.js` - `chains` object

### Branding

- Replace `public/favicon.svg` with your logo
- Update `src/components/Header.jsx` logo
- Modify colors in `tailwind.config.js`

## API Integration (Production)

Replace the demo allocations with an API call:

```javascript
// In ClaimCard.jsx
useEffect(() => {
  async function fetchAllocation() {
    const response = await fetch(`/api/allocation/${address}`);
    const data = await response.json();
    
    if (data.allocation) {
      setAllocation({
        amount: BigInt(data.amount),
        proof: data.proof,
      });
    }
  }
  
  if (address) fetchAllocation();
}, [address]);
```

## License

MIT
