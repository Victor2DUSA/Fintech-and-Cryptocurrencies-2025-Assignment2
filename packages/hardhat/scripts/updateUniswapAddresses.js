#!/usr/bin/env node

/**
 * Helper script to update Uniswap contract addresses in Assignment2.ts
 * 
 * Usage:
 * node scripts/updateUniswapAddresses.js <weth9> <factory> <positionManager> <swapRouter>
 * 
 * Example:
 * node scripts/updateUniswapAddresses.js 0x1234... 0x5678... 0x9abc... 0xdef0...
 */

const fs = require('fs');
const path = require('path');

function updateAddresses(weth9, factory, positionManager, swapRouter) {
  const testFilePath = path.join(__dirname, '../test/Assignment2.ts');
  
  if (!fs.existsSync(testFilePath)) {
    console.error('❌ Assignment2.ts not found at:', testFilePath);
    process.exit(1);
  }

  let content = fs.readFileSync(testFilePath, 'utf8');

  // Update each address
  content = content.replace(
    /const factoryAddress = "0x0000000000000000000000000000000000000000";/,
    `const factoryAddress = "${factory}";`
  );
  
  content = content.replace(
    /const swapRouterAddress = "0x0000000000000000000000000000000000000000";/,
    `const swapRouterAddress = "${swapRouter}";`
  );
  
  content = content.replace(
    /const positionManagerAddress = "0x0000000000000000000000000000000000000000";/,
    `const positionManagerAddress = "${positionManager}";`
  );
  
  content = content.replace(
    /const WETHTokenAddress = "0x0000000000000000000000000000000000000000";/,
    `const WETHTokenAddress = "${weth9}";`
  );

  fs.writeFileSync(testFilePath, content);
  
  console.log('✅ Successfully updated Uniswap addresses in Assignment2.ts:');
  console.log('   WETH9:', weth9);
  console.log('   Factory:', factory);
  console.log('   Position Manager:', positionManager);
  console.log('   Swap Router:', swapRouter);
}

// Parse command line arguments
const args = process.argv.slice(2);

if (args.length !== 4) {
  console.error('❌ Usage: node updateUniswapAddresses.js <weth9> <factory> <positionManager> <swapRouter>');
  console.error('');
  console.error('Example:');
  console.error('node updateUniswapAddresses.js 0x1234... 0x5678... 0x9abc... 0xdef0...');
  process.exit(1);
}

const [weth9, factory, positionManager, swapRouter] = args;

// Validate addresses
const addressRegex = /^0x[a-fA-F0-9]{40}$/;
if (!addressRegex.test(weth9) || !addressRegex.test(factory) || 
    !addressRegex.test(positionManager) || !addressRegex.test(swapRouter)) {
  console.error('❌ All arguments must be valid Ethereum addresses (0x followed by 40 hex characters)');
  process.exit(1);
}

updateAddresses(weth9, factory, positionManager, swapRouter);