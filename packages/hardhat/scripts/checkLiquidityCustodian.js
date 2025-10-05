const hre = require("hardhat");

async function main() {
  const { ethers } = hre;
  
  // We need to deploy LiquidityCustodian first to get its address
  // Let's simulate what the test does
  
  const factoryAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const positionManagerAddress = "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707";
  const wethAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  // Deploy MemeCoin
  const MemeCoinFactory = await ethers.getContractFactory("MemeCoin");
  const memeCoin = await MemeCoinFactory.deploy();
  await memeCoin.waitForDeployment();
  const mcAddress = await memeCoin.getAddress();
  
  console.log("🔍 Checking LiquidityCustodian deployment...");
  console.log(`MC Token: ${mcAddress}`);
  console.log(`Factory: ${factoryAddress}`);
  console.log(`Position Manager: ${positionManagerAddress}`);
  console.log(`WETH: ${wethAddress}`);
  
  try {
    // Deploy LiquidityCustodian
    const LiquidityCustodianFactory = await ethers.getContractFactory("LiquidityCustodian");
    const liquidityCustodian = await LiquidityCustodianFactory.deploy(
      factoryAddress,
      positionManagerAddress,
      mcAddress,
      wethAddress,
    );
    await liquidityCustodian.waitForDeployment();
    const custodianAddress = await liquidityCustodian.getAddress();
    
    console.log(`✅ LiquidityCustodian deployed at: ${custodianAddress}`);
    
    // Check the stored addresses
    const storedToken = await liquidityCustodian.token();
    const storedWeth = await liquidityCustodian.weth();
    const storedFactory = await liquidityCustodian.uniswapV3Factory();
    const storedPositionManager = await liquidityCustodian.uniswapPositionManager();
    
    console.log(`\n📋 Stored addresses in contract:`);
    console.log(`Token: ${storedToken} ${storedToken === mcAddress ? '✅' : '❌'}`);
    console.log(`WETH: ${storedWeth} ${storedWeth === wethAddress ? '✅' : '❌'}`);
    console.log(`Factory: ${storedFactory} ${storedFactory === factoryAddress ? '✅' : '❌'}`);
    console.log(`Position Manager: ${storedPositionManager} ${storedPositionManager === positionManagerAddress ? '✅' : '❌'}`);
    
    // Now try to call createPool
    console.log(`\n🏭 Testing createPool...`);
    const tx = await liquidityCustodian.createPool();
    const receipt = await tx.wait();
    
    console.log(`✅ Pool created successfully!`);
    console.log(`Transaction hash: ${receipt.hash}`);
    
    const poolAddress = await liquidityCustodian.liquidityPoolAddress();
    console.log(`Pool address: ${poolAddress}`);
    
  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    
    // Let's see if we can get more details
    if (error.message.includes("function selector was not recognized")) {
      console.log(`\n🔍 This suggests an interface mismatch or wrong contract address`);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });