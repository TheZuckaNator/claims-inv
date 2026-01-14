import { mainnet, sepolia, base, baseSepolia } from 'viem/chains';

// Privy App ID - Replace with your Privy App ID from the Privy Dashboard
export const PRIVY_APP_ID = import.meta.env.VITE_PRIVY_APP_ID || 'your-privy-app-id';

// Supported chains configuration
export const SUPPORTED_CHAINS = [mainnet, sepolia, base, baseSepolia];

// Privy configuration
export const privyConfig = {
  // Appearance
  appearance: {
    theme: 'dark',
    accentColor: '#00ffd5',
    logo: '/favicon.svg',
    showWalletLoginFirst: true,
  },
  // Login methods - wallet uses Privy's built-in connector (no WalletConnect)
  loginMethods: ['wallet', 'email', 'google', 'twitter'],
  // Embedded wallets config
  embeddedWallets: {
    createOnLogin: 'users-without-wallets',
    noPromptOnSignature: false,
  },
  // Chain configuration
  defaultChain: sepolia,
  supportedChains: SUPPORTED_CHAINS,
  // External wallets - explicitly disable WalletConnect
  externalWallets: {
    coinbaseWallet: {
      connectionOptions: 'smartWalletOnly',
    },
  },
};

// Chain metadata for UI
export const CHAIN_INFO = {
  1: {
    name: 'Ethereum',
    icon: '⟠',
    color: '#627EEA',
    explorer: 'https://etherscan.io',
  },
  11155111: {
    name: 'Sepolia',
    icon: '⟠',
    color: '#627EEA',
    explorer: 'https://sepolia.etherscan.io',
  },
  8453: {
    name: 'Base',
    icon: '🔵',
    color: '#0052FF',
    explorer: 'https://basescan.org',
  },
  84532: {
    name: 'Base Sepolia',
    icon: '🔵',
    color: '#0052FF',
    explorer: 'https://sepolia.basescan.org',
  },
};
