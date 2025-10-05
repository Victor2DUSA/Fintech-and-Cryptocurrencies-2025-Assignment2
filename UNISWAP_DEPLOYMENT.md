# Uniswap V3 Deployment Instructions

This document provides step-by-step instructions for deploying Uniswap V3 contracts and updating the test configuration.

## Prerequisites

1. **Clone the Uniswap deployment repository:**

   ```bash
   # Navigate to a directory of your choice
   cd /path/to/your/workspace

   # Clone the deployment repository
   git clone https://github.com/FinHubSA/hardhat-uniswapV3-deploy.git

   # Navigate into the repository
   cd hardhat-uniswapV3-deploy

   # Install dependencies
   npm install
   ```

## Deployment Steps

### Step 1: Start Local Hardhat Chain

In your **main project** (EthereumClassAssignment-2025), start the local blockchain:

```bash
# In EthereumClassAssignment-2025 directory
yarn chain
```

Keep this terminal running throughout the process.

### Step 2: Deploy Uniswap Contracts

In a **new terminal**, navigate to the hardhat-uniswapV3-deploy directory and deploy:

```bash
# In hardhat-uniswapV3-deploy directory
npx hardhat deploy-uniswap
```

### Step 3: Copy Deployed Addresses

After successful deployment, the terminal will output addresses like:

```
✅ Uniswap V3 Deployment Complete!
WETH9: 0x1234567890123456789012345678901234567890
Factory: 0x2345678901234567890123456789012345678901
SwapRouter: 0x3456789012345678901234567890123456789012
NonfungiblePositionManager: 0x4567890123456789012345678901234567890123
```

### Step 4: Update Test Configuration

#### Option A: Manual Update

Edit `packages/hardhat/test/Assignment2.ts` and replace the zero addresses:

```typescript
// Replace these lines:
const factoryAddress = "0x0000000000000000000000000000000000000000";
const swapRouterAddress = "0x0000000000000000000000000000000000000000";
const positionManagerAddress = "0x0000000000000000000000000000000000000000";
const WETHTokenAddress = "0x0000000000000000000000000000000000000000";

// With the actual deployed addresses:
const factoryAddress = "0x2345678901234567890123456789012345678901";
const swapRouterAddress = "0x3456789012345678901234567890123456789012";
const positionManagerAddress = "0x4567890123456789012345678901234567890123";
const WETHTokenAddress = "0x1234567890123456789012345678901234567890";
```

#### Option B: Use Helper Script

Use the provided helper script to update addresses automatically:

```bash
# In EthereumClassAssignment-2025/packages/hardhat directory
node scripts/updateUniswapAddresses.js \
  0x1234567890123456789012345678901234567890 \
  0x2345678901234567890123456789012345678901 \
  0x4567890123456789012345678901234567890123 \
  0x3456789012345678901234567890123456789012
```

**Arguments order:** WETH9, Factory, PositionManager, SwapRouter

### Step 5: Run Tests

Once addresses are updated, run the tests:

```bash
# In EthereumClassAssignment-2025/packages/hardhat directory
yarn test test/Assignment2.ts
```

## Troubleshooting

### Common Issues

1. **"Transaction reverted: function call to a non-contract account"**

   - This means the addresses are still zero or incorrect
   - Verify that Uniswap contracts were deployed successfully
   - Check that you copied the correct addresses

2. **"could not decode result data"**

   - Usually indicates contract interaction with zero address
   - Ensure all four addresses are properly set

3. **Network connection issues**
   - Make sure `yarn chain` is running in the main project
   - Ensure both projects are connecting to the same local network (usually localhost:8545)

### Verification Steps

Before running tests, verify the setup:

```bash
# Check that addresses are updated (should not show any zero addresses)
grep "0x0000000000000000000000000000000000000000" packages/hardhat/test/Assignment2.ts

# If the above command returns nothing, addresses are properly set
```

## Expected Test Results

After successful deployment and configuration, all tests should pass:

```
🚩 Uniswap Dex: 🏵 Liquidity Custodian 🤖
  ✅ Should deploy MemeCoin
  ✅ Should deploy LiquidityCustodian
  ✅ Should set Liquidity Pool
  ✅ Should mint Liquidity
  MemeCoin Tests
    ✅ Should have a total supply of 1000 tokens with 18 decimals
    ✅ Should mint all tokens to the owner on deployment
    ✅ Should have correct token name and symbol
```

## Next Steps

Once all tests pass, you can proceed with additional functionality like:

- Testing NFT withdrawal using `retrieveNFT`
- Adding error condition tests
- Testing with multiple users
- Gas optimization analysis
