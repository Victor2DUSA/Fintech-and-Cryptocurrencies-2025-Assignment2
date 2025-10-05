const hre = require("hardhat");

async function main() {
  const { ethers } = hre;
  
  // The addresses you provided
  const factoryAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const positionManagerAddress = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";
  const wethAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  console.log("🔍 Verifying Uniswap contract interfaces...\n");
  
  try {
    // Check if contracts exist at these addresses
    const factoryCode = await ethers.provider.getCode(factoryAddress);
    const positionManagerCode = await ethers.provider.getCode(positionManagerAddress);
    const wethCode = await ethers.provider.getCode(wethAddress);
    
    console.log("📋 Contract Code Check:");
    console.log(`Factory (${factoryAddress}): ${factoryCode.length > 2 ? '✅ Has code' : '❌ No code'}`);
    console.log(`Position Manager (${positionManagerAddress}): ${positionManagerCode.length > 2 ? '✅ Has code' : '❌ No code'}`);
    console.log(`WETH (${wethAddress}): ${wethCode.length > 2 ? '✅ Has code' : '❌ No code'}\n`);
    
    // Try to interact with factory
    console.log("🏭 Testing Factory Interface:");
    try {
      const factory = await ethers.getContractAt("IUniswapV3Factory", factoryAddress);
      console.log("✅ Factory interface loaded successfully");
      
      // Try to call a view function
      try {
        const owner = await factory.owner();
        console.log(`✅ Factory owner: ${owner}`);
      } catch (e) {
        console.log(`❌ Factory.owner() failed: ${e.message}`);
      }
      
      // Try to check if createPool function exists
      try {
        // This should fail but tell us about the function
        await factory.createPool.staticCall("0x1234567890123456789012345678901234567890", "0x1234567890123456789012345678901234567891", 3000);
      } catch (e) {
        if (e.message.includes("function selector was not recognized")) {
          console.log(`❌ Factory.createPool() function not found`);
        } else {
          console.log(`✅ Factory.createPool() function exists (failed with: ${e.message.substring(0, 50)}...)`);
        }
      }
    } catch (e) {
      console.log(`❌ Factory interface failed: ${e.message}`);
    }
    
    // Try to interact with WETH
    console.log("\n💰 Testing WETH Interface:");
    try {
      const weth = await ethers.getContractAt("IWETH9", wethAddress);
      console.log("✅ WETH interface loaded successfully");
      
      // Try to call different functions to see what's available
      try {
        const name = await weth.name();
        console.log(`✅ WETH name: ${name}`);
      } catch (e) {
        console.log(`❌ WETH.name() failed: ${e.message}`);
      }
      
      try {
        const symbol = await weth.symbol();
        console.log(`✅ WETH symbol: ${symbol}`);
      } catch (e) {
        console.log(`❌ WETH.symbol() failed: ${e.message}`);
      }
      
      try {
        const totalSupply = await weth.totalSupply();
        console.log(`✅ WETH totalSupply: ${totalSupply}`);
      } catch (e) {
        console.log(`❌ WETH.totalSupply() failed: ${e.message}`);
      }
    } catch (e) {
      console.log(`❌ WETH interface failed: ${e.message}`);
    }
    
    // Try to interact with Position Manager
    console.log("\n🎯 Testing Position Manager Interface:");
    try {
      const positionManager = await ethers.getContractAt("INonfungiblePositionManager", positionManagerAddress);
      console.log("✅ Position Manager interface loaded successfully");
      
      // Try to call a view function
      try {
        const factory = await positionManager.factory();
        console.log(`✅ Position Manager factory: ${factory}`);
      } catch (e) {
        console.log(`❌ Position Manager.factory() failed: ${e.message}`);
      }
    } catch (e) {
      console.log(`❌ Position Manager interface failed: ${e.message}`);
    }
    
  } catch (error) {
    console.error("❌ Error during verification:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });