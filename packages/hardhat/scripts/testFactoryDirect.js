const hre = require("hardhat");

async function main() {
  const { ethers } = hre;
  
  const factoryAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const wethAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  // Deploy a test MemeCoin to get its address
  const MemeCoinFactory = await ethers.getContractFactory("MemeCoin");
  const memeCoin = await MemeCoinFactory.deploy();
  await memeCoin.waitForDeployment();
  const mcAddress = await memeCoin.getAddress();
  
  console.log("🧪 Testing Factory createPool function directly...");
  console.log(`Factory: ${factoryAddress}`);
  console.log(`WETH: ${wethAddress}`);
  console.log(`MC Token: ${mcAddress}`);
  
  try {
    const factory = await ethers.getContractAt("IUniswapV3Factory", factoryAddress);
    
    // Sort addresses like the contract does
    const token0 = wethAddress < mcAddress ? wethAddress : mcAddress;
    const token1 = wethAddress < mcAddress ? mcAddress : wethAddress;
    const fee = 10000; // 1%
    
    console.log(`\nSorted addresses:`);
    console.log(`Token0: ${token0}`);
    console.log(`Token1: ${token1}`);
    console.log(`Fee: ${fee}`);
    
    // Try to create pool
    console.log(`\n🏭 Attempting to create pool...`);
    const tx = await factory.createPool(token0, token1, fee);
    const receipt = await tx.wait();
    
    console.log(`✅ Pool created successfully!`);
    console.log(`Transaction hash: ${receipt.hash}`);
    
    // Get the pool address
    const poolAddress = await factory.getPool(token0, token1, fee);
    console.log(`Pool address: ${poolAddress}`);
    
  } catch (error) {
    console.log(`❌ Error creating pool: ${error.message}`);
    
    // Try to see if the function exists with different parameters
    try {
      const factory = await ethers.getContractAt("IUniswapV3Factory", factoryAddress);
      // Try with different fee
      await factory.createPool.staticCall(wethAddress, mcAddress, 3000);
      console.log(`✅ createPool function exists but failed with different error`);
    } catch (e2) {
      if (e2.message.includes("function selector was not recognized")) {
        console.log(`❌ createPool function does not exist on this contract`);
      } else {
        console.log(`✅ createPool function exists: ${e2.message.substring(0, 100)}...`);
      }
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });