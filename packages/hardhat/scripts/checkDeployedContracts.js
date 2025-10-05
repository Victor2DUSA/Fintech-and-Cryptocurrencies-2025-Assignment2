const hre = require("hardhat");

async function main() {
  const { ethers } = hre;
  
  // The addresses you provided
  const addresses = [
    { name: "Factory", address: "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512" },
    { name: "Position Manager", address: "0x5FC8d32690cc91D4c39d9d3abcBD16989F875707" },
    { name: "WETH", address: "0x5FbDB2315678afecb367f032d93F642f64180aa3" }
  ];
  
  console.log("🔍 Checking what contracts are actually deployed...\n");
  
  for (const contract of addresses) {
    console.log(`📋 Checking ${contract.name} at ${contract.address}:`);
    
    try {
      // Check if it's a MemeCoin
      try {
        const memeCoin = await ethers.getContractAt("MemeCoin", contract.address);
        const name = await memeCoin.name();
        const symbol = await memeCoin.symbol();
        console.log(`   ✅ This is a MemeCoin! Name: ${name}, Symbol: ${symbol}`);
        continue;
      } catch (e) {
        // Not a MemeCoin
      }
      
      // Check if it's a LiquidityCustodian
      try {
        const custodian = await ethers.getContractAt("LiquidityCustodian", contract.address);
        const token = await custodian.token();
        const weth = await custodian.weth();
        console.log(`   ✅ This is a LiquidityCustodian! Token: ${token}, WETH: ${weth}`);
        continue;
      } catch (e) {
        // Not a LiquidityCustodian
      }
      
      // Check if it has basic ERC20 functions
      try {
        const erc20 = await ethers.getContractAt("IERC20", contract.address);
        const totalSupply = await erc20.totalSupply();
        console.log(`   ✅ This is an ERC20 token with totalSupply: ${totalSupply}`);
        continue;
      } catch (e) {
        // Not a basic ERC20
      }
      
      console.log(`   ❓ Unknown contract type`);
      
    } catch (error) {
      console.log(`   ❌ Error checking contract: ${error.message}`);
    }
    
    console.log("");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });