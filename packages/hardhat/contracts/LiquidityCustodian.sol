// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity ^0.7.0;
pragma abicoder v2;

import "@openzeppelin/contracts/token/ERC721/IERC721Receiver.sol";
import "@uniswap/v3-core/contracts/interfaces/IUniswapV3Pool.sol";
import "@uniswap/v3-core/contracts/interfaces/IUniswapV3Factory.sol";
import "@uniswap/v3-core/contracts/libraries/TickMath.sol";
import "@uniswap/v3-periphery/contracts/interfaces/ISwapRouter.sol";
import "@uniswap/v3-periphery/contracts/interfaces/INonfungiblePositionManager.sol";
import "@uniswap/v3-periphery/contracts/libraries/TransferHelper.sol";
import "@uniswap/v3-periphery/contracts/base/LiquidityManagement.sol";

import "hardhat/console.sol";

// Make this contract a IERC721Receiver to handle NFT transfers
contract LiquidityCustodian is IERC721Receiver {
    address public immutable token;
    address public immutable weth;
    address public liquidityPoolAddress;

    int24 private _poolTick = 0; // Default tick for 1:1 price ratio
    uint24 private constant _dexPoolFee = 10_000; // 1%

    INonfungiblePositionManager public immutable uniswapPositionManager;
    IUniswapV3Factory public immutable uniswapV3Factory;

    event PoolCreated(address tk, address pool, uint160 sqrtPriceX96);

    /// @notice Represents the deposit of an NFT
    struct Deposit {
        address owner;
        uint128 liquidity;
        address token0;
        address token1;
        uint24 fee;
        int24 tickLower;
        int24 tickUpper;
    }

    /// @dev deposits[tokenId] => Deposit
    mapping(uint256 => Deposit) public deposits;

    /// @dev liquidityTokens[address] => uint256[]
    mapping(address => uint256[]) public liquidityTokens;

    constructor(address _uniswapV3Factory, address _uniswapPositionManager, address _token, address _weth) {
        uniswapV3Factory = IUniswapV3Factory(_uniswapV3Factory);
        uniswapPositionManager = INonfungiblePositionManager(_uniswapPositionManager);

        token = _token;
        weth = _weth;
    }

    /// @notice Creates and initializes a WETH/TOKEN liquidity pool
    function createPool() public {
        // Assign WETH and MC addresses to new variables token0_ and token1_ addresses
        // For a uniswap pool token0 address should be strictly less than token1
        address token0_ = weth < token ? weth : token;
        address token1_ = weth < token ? token : weth;

        // Create a liquidity pool of WETH and MC token using uniswap factory
        address liquidityPoolAddress_ = uniswapV3Factory.createPool(token0_, token1_, _dexPoolFee);

        // Assign the liquidityPoolAddress
        liquidityPoolAddress = liquidityPoolAddress_;

        // Get the square of the price using at the _poolTick TickMath library from Uniswap
        // sqrtPriceX96 is a Fixed point Q64.96 number representing the sqrt of the ratio of the two assets (token1/token0)
        uint160 sqrtPriceX96 = TickMath.getSqrtRatioAtTick(_poolTick);

        // Initialize the pool with the sqrtPriceX96
        IUniswapV3Pool(liquidityPoolAddress_).initialize(sqrtPriceX96);

        // Emit the PoolCreate event
        emit PoolCreated(token, liquidityPoolAddress_, sqrtPriceX96);
    }

    /// @notice Handles the receipt of an NFT
    /// @dev The ERC721 smart contract calls this function on the recipient after a `transfer`
    /// @param operator The address which called `safeTransferFrom` function
    /// @param from The address which previously owned the token
    /// @param tokenId The NFT identifier which is being transferred
    /// @param data Additional data with no specified format
    /// @return bytes4 `bytes4(keccak256("onERC721Received(address,address,uint256,bytes)"))`
    function onERC721Received(
        address operator,
        address from,
        uint256 tokenId,
        bytes calldata data
    ) external override returns (bytes4) {
        // Create a deposit for the sender of the NFT
        _createDeposit(from, tokenId);
        return IERC721Receiver.onERC721Received.selector;
    }

    /// @notice Stores the details of the deposited liquidity position's NFT
    /// @param owner The address of the liquidity position owner
    /// @param tokenId Id of the ERC721 token minted to represent ownership of the liquidity position
    function _createDeposit(address owner, uint256 tokenId) internal {
        // Get the details of the liquidity position from the uniswap NFT manager
        (
            ,
            ,
            address token0,
            address token1,
            uint24 fee,
            int24 tickLower,
            int24 tickUpper,
            uint128 liquidity,
            ,
            ,
            ,

        ) = uniswapPositionManager.positions(tokenId);

        // Create Deposit object using the details above and store it in the deposits mapping
        deposits[tokenId] = Deposit({
            owner: owner,
            liquidity: liquidity,
            token0: token0,
            token1: token1,
            fee: fee,
            tickLower: tickLower,
            tickUpper: tickUpper
        });

        // Store the tokenId in the owner's token array that is in the liquidityTokens mapping
        liquidityTokens[owner].push(tokenId);
    }

    /// @notice Takes in an address and index as parameters and returns a tokenId.
    /// @param owner The address of the liquidity position owner
    /// @param index The index of the tokenId to be returned if the owner has more than 1 liquidity positions
    /// @return uint256 TokenId that represents the liquidity position owned by the address
    function liquidityTokenByIndex(address owner, uint256 index) public view virtual returns (uint256) {
        require(liquidityTokens[owner].length > 0, "The address has no liquidity tokens");

        uint256[] memory _liquidityTokens = liquidityTokens[owner];

        require(index < _liquidityTokens.length, "The index is out of bounds");

        return _liquidityTokens[index];
    }

    /// @notice Calls the mint function defined in periphery, mints amounts of tokens passed in the parameters
    /// Providing liquidity in both assets means liquidity will be earning fees and is considered in-range.
    /// @return tokenId The id of the newly minted ERC721
    /// @return liquidity The amount of liquidity for the position
    /// @return amount0 The amount of token0
    /// @return amount1 The amount of token1
    function mintNewPosition(
        uint256 tokenAmountToMint,
        uint256 wethAmountToMint
    ) external returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1) {
        (address token0_, address token1_) = token < weth ? (token, weth) : (weth, token);
        (uint256 amount0ToMint, uint256 amount1ToMint) = token < weth
            ? (tokenAmountToMint, wethAmountToMint)
            : (wethAmountToMint, tokenAmountToMint);

        // Transfer the token0, amount0ToMint, from the msg.sender to this contract
        TransferHelper.safeTransferFrom(token0_, msg.sender, address(this), amount0ToMint);

        // Transfer the token1, amount1ToMint, from the msg.sender to this contract
        TransferHelper.safeTransferFrom(token1_, msg.sender, address(this), amount1ToMint);

        // Approve the uniswap position manager to transfer amount0ToMint of token0
        TransferHelper.safeApprove(token0_, address(uniswapPositionManager), amount0ToMint);

        // Approve the uniswap position manager to transfer amount1ToMint of token1
        TransferHelper.safeApprove(token1_, address(uniswapPositionManager), amount1ToMint);

        INonfungiblePositionManager.MintParams memory params = INonfungiblePositionManager.MintParams({
            token0: token0_,
            token1: token1_,
            fee: _dexPoolFee,
            tickLower: -887200,
            tickUpper: 887200,
            amount0Desired: amount0ToMint,
            amount1Desired: amount1ToMint,
            amount0Min: 0,
            amount1Min: 0,
            recipient: address(this),
            deadline: block.timestamp
        });

        // Mint the liquidity position in the uniswap position manager using the params above
        // This returns the tokenId of the minted NFT that represents the liquidity position
        (tokenId, liquidity, amount0, amount1) = uniswapPositionManager.mint(params);

        // Create the deposit record for the minter/msg.sender
        _createDeposit(msg.sender, tokenId);

        // Remove allowance and refund in both assets.
        if (amount0 < amount0ToMint) {
            TransferHelper.safeApprove(token0_, address(uniswapPositionManager), 0);
            uint256 refund0 = amount0ToMint - amount0;
            TransferHelper.safeTransfer(token0_, msg.sender, refund0);
        }

        if (amount1 < amount1ToMint) {
            TransferHelper.safeApprove(token1_, address(uniswapPositionManager), 0);
            uint256 refund1 = amount1ToMint - amount1;
            TransferHelper.safeTransfer(token1_, msg.sender, refund1);
        }
    }

    /// @notice Transfers the NFT to the owner
    /// @param tokenId The id of the erc721
    function retrieveNFT(uint256 tokenId) external {
        // must be the owner of the NFT
        require(msg.sender == deposits[tokenId].owner, "Not the owner");
        // transfer ownership to original owner
        uniswapPositionManager.safeTransferFrom(address(this), msg.sender, tokenId);
        //remove information related to tokenId
        delete deposits[tokenId];
        _deleteLiquidityToken(msg.sender, tokenId);
    }

    // Complete the functions _deleteLiquidityToken
    function _deleteLiquidityToken(address ownerAddress, uint256 tokenId) private {
        uint256[] storage tokens = liquidityTokens[ownerAddress];

        // Find tokenId index in owner's liquidityTokens array
        for (uint256 i = 0; i < tokens.length; i++) {
            if (tokens[i] == tokenId) {
                // Remove tokenId by swapping with last element and popping
                tokens[i] = tokens[tokens.length - 1];
                tokens.pop();
                return;
            }
        }

        // Handle case where tokenId is not found - revert
        revert("TokenId not found in owner's array");
    }
}
