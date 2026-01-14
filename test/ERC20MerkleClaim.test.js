const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-network-helpers");
const { StandardMerkleTree } = require("@openzeppelin/merkle-tree");

describe("ERC20MerkleClaim", function () {
  // Test constants
  const TOKEN_NAME = "Test Token";
  const TOKEN_SYMBOL = "TEST";
  const TOKEN_DECIMALS = 18;
  const INITIAL_SUPPLY = ethers.parseEther("1000000"); // 1M tokens

  // Time constants
  const ONE_DAY = 24 * 60 * 60;
  const ONE_WEEK = 7 * ONE_DAY;

  // Test allocations
  const ALLOCATIONS = [
    { index: 0, amount: ethers.parseEther("1000") },  // 1000 tokens
    { index: 1, amount: ethers.parseEther("500") },   // 500 tokens
    { index: 2, amount: ethers.parseEther("250") },   // 250 tokens
    { index: 3, amount: ethers.parseEther("100") },   // 100 tokens
  ];

  /**
   * Deploy fixture - sets up all contracts and merkle tree
   */
  async function deployFixture() {
    const [owner, fundingWallet, user1, user2, user3, user4, nonEligible] = await ethers.getSigners();

    // Deploy mock token
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const token = await MockERC20.deploy(TOKEN_NAME, TOKEN_SYMBOL, TOKEN_DECIMALS);
    await token.waitForDeployment();

    // Mint tokens to funding wallet
    await token.mint(fundingWallet.address, INITIAL_SUPPLY);

    // Create allocations with actual addresses
    const users = [user1, user2, user3, user4];
    const allocationsWithAddresses = ALLOCATIONS.map((alloc, i) => ({
      address: users[i].address.toLowerCase(),
      amount: alloc.amount.toString(),
    }));

    // Generate Merkle tree
    const values = allocationsWithAddresses.map(({ address, amount }) => [address, amount]);
    const tree = StandardMerkleTree.of(values, ["address", "uint256"]);
    const merkleRoot = tree.root;

    // Generate proofs
    const proofs = {};
    for (const [i, v] of tree.entries()) {
      proofs[v[0].toLowerCase()] = {
        amount: v[1],
        proof: tree.getProof(i),
      };
    }

    // Set claim window
    const currentTime = await time.latest();
    const claimStartTime = currentTime + ONE_DAY;
    const claimEndTime = currentTime + ONE_WEEK;

    // Deploy claim contract
    const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
    const merkleClaim = await ERC20MerkleClaim.deploy(
      await token.getAddress(),
      fundingWallet.address,
      merkleRoot,
      claimStartTime,
      claimEndTime
    );
    await merkleClaim.waitForDeployment();

    // Approve claim contract to spend tokens from funding wallet
    const totalAllocation = ALLOCATIONS.reduce((sum, a) => sum + a.amount, 0n);
    await token.connect(fundingWallet).approve(await merkleClaim.getAddress(), totalAllocation);

    return {
      token,
      merkleClaim,
      merkleRoot,
      tree,
      proofs,
      owner,
      fundingWallet,
      users: { user1, user2, user3, user4 },
      nonEligible,
      claimStartTime,
      claimEndTime,
      allocationsWithAddresses,
    };
  }

  // ============================================
  // DEPLOYMENT TESTS
  // ============================================
  describe("Deployment", function () {
    it("Should set the correct token address", async function () {
      const { merkleClaim, token } = await loadFixture(deployFixture);
      expect(await merkleClaim.token()).to.equal(await token.getAddress());
    });

    it("Should set the correct funding wallet", async function () {
      const { merkleClaim, fundingWallet } = await loadFixture(deployFixture);
      expect(await merkleClaim.fundingWallet()).to.equal(fundingWallet.address);
    });

    it("Should set the correct merkle root", async function () {
      const { merkleClaim, merkleRoot } = await loadFixture(deployFixture);
      expect(await merkleClaim.merkleRoot()).to.equal(merkleRoot);
    });

    it("Should set the correct claim window", async function () {
      const { merkleClaim, claimStartTime, claimEndTime } = await loadFixture(deployFixture);
      expect(await merkleClaim.claimStartTime()).to.equal(claimStartTime);
      expect(await merkleClaim.claimEndTime()).to.equal(claimEndTime);
    });

    it("Should set the correct owner", async function () {
      const { merkleClaim, owner } = await loadFixture(deployFixture);
      expect(await merkleClaim.owner()).to.equal(owner.address);
    });

    it("Should start unpaused", async function () {
      const { merkleClaim } = await loadFixture(deployFixture);
      expect(await merkleClaim.paused()).to.be.false;
    });

    it("Should revert if token address is zero", async function () {
      const [owner, fundingWallet] = await ethers.getSigners();
      const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
      
      const currentTime = await time.latest();
      await expect(
        ERC20MerkleClaim.deploy(
          ethers.ZeroAddress,
          fundingWallet.address,
          ethers.ZeroHash,
          currentTime + ONE_DAY,
          currentTime + ONE_WEEK
        )
      ).to.be.revertedWithCustomError(ERC20MerkleClaim, "ZeroAddress");
    });

    it("Should revert if funding wallet is zero", async function () {
      const { token } = await loadFixture(deployFixture);
      const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
      
      const currentTime = await time.latest();
      await expect(
        ERC20MerkleClaim.deploy(
          await token.getAddress(),
          ethers.ZeroAddress,
          ethers.ZeroHash,
          currentTime + ONE_DAY,
          currentTime + ONE_WEEK
        )
      ).to.be.revertedWithCustomError(ERC20MerkleClaim, "ZeroAddress");
    });

    it("Should revert if start time >= end time", async function () {
      const { token, fundingWallet } = await loadFixture(deployFixture);
      const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
      
      const currentTime = await time.latest();
      await expect(
        ERC20MerkleClaim.deploy(
          await token.getAddress(),
          fundingWallet.address,
          ethers.ZeroHash,
          currentTime + ONE_WEEK,
          currentTime + ONE_DAY
        )
      ).to.be.revertedWithCustomError(ERC20MerkleClaim, "InvalidTimeWindow");
    });

    it("Should revert if start time equals end time", async function () {
      const { token, fundingWallet } = await loadFixture(deployFixture);
      const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
      
      const currentTime = await time.latest();
      await expect(
        ERC20MerkleClaim.deploy(
          await token.getAddress(),
          fundingWallet.address,
          ethers.ZeroHash,
          currentTime + ONE_DAY,
          currentTime + ONE_DAY
        )
      ).to.be.revertedWithCustomError(ERC20MerkleClaim, "InvalidTimeWindow");
    });
  });

  // ============================================
  // CLAIM TESTS
  // ============================================
  describe("Claiming", function () {
    it("Should allow eligible user to claim tokens", async function () {
      const { merkleClaim, token, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      // Move to claim window
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      const balanceBefore = await token.balanceOf(users.user1.address);
      
      await expect(merkleClaim.connect(users.user1).claim(amount, proof))
        .to.emit(merkleClaim, "Claimed")
        .withArgs(users.user1.address, amount);

      const balanceAfter = await token.balanceOf(users.user1.address);
      expect(balanceAfter - balanceBefore).to.equal(BigInt(amount));
    });

    it("Should update hasClaimed status after claiming", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      expect(await merkleClaim.hasClaimed(users.user1.address)).to.be.false;
      
      await merkleClaim.connect(users.user1).claim(amount, proof);
      
      expect(await merkleClaim.hasClaimed(users.user1.address)).to.be.true;
    });

    it("Should update claimedAmount after claiming", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await merkleClaim.connect(users.user1).claim(amount, proof);
      
      expect(await merkleClaim.claimedAmount(users.user1.address)).to.equal(amount);
    });

    it("Should update totalClaimed after claiming", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      expect(await merkleClaim.totalClaimed()).to.equal(0);

      // First claim
      const user1Address = users.user1.address.toLowerCase();
      const { amount: amount1, proof: proof1 } = proofs[user1Address];
      await merkleClaim.connect(users.user1).claim(amount1, proof1);
      
      expect(await merkleClaim.totalClaimed()).to.equal(amount1);

      // Second claim
      const user2Address = users.user2.address.toLowerCase();
      const { amount: amount2, proof: proof2 } = proofs[user2Address];
      await merkleClaim.connect(users.user2).claim(amount2, proof2);
      
      expect(await merkleClaim.totalClaimed()).to.equal(BigInt(amount1) + BigInt(amount2));
    });

    it("Should allow multiple users to claim", async function () {
      const { merkleClaim, token, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      // All users claim
      for (const [key, user] of Object.entries(users)) {
        const userAddress = user.address.toLowerCase();
        const { amount, proof } = proofs[userAddress];
        
        await merkleClaim.connect(user).claim(amount, proof);
        expect(await token.balanceOf(user.address)).to.equal(amount);
      }
    });

    it("Should revert if claiming before window opens", async function () {
      const { merkleClaim, users, proofs } = await loadFixture(deployFixture);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(
        merkleClaim.connect(users.user1).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "ClaimWindowNotOpen");
    });

    it("Should revert if claiming after window closes", async function () {
      const { merkleClaim, users, proofs, claimEndTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimEndTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(
        merkleClaim.connect(users.user1).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "ClaimWindowEnded");
    });

    it("Should revert if user has already claimed", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await merkleClaim.connect(users.user1).claim(amount, proof);

      await expect(
        merkleClaim.connect(users.user1).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "AlreadyClaimed");
    });

    it("Should revert with invalid proof", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount } = proofs[userAddress];
      const invalidProof = [ethers.ZeroHash];

      await expect(
        merkleClaim.connect(users.user1).claim(amount, invalidProof)
      ).to.be.revertedWithCustomError(merkleClaim, "InvalidProof");
    });

    it("Should revert with wrong amount", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { proof } = proofs[userAddress];
      const wrongAmount = ethers.parseEther("9999");

      await expect(
        merkleClaim.connect(users.user1).claim(wrongAmount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "InvalidProof");
    });

    it("Should revert if non-eligible address tries to claim", async function () {
      const { merkleClaim, nonEligible, proofs, users, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      // Try to use another user's proof
      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(
        merkleClaim.connect(nonEligible).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "InvalidProof");
    });

    it("Should revert if contract is paused", async function () {
      const { merkleClaim, owner, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);
      await merkleClaim.connect(owner).pause();

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(
        merkleClaim.connect(users.user1).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "EnforcedPause");
    });

    it("Should work after unpausing", async function () {
      const { merkleClaim, owner, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);
      
      await merkleClaim.connect(owner).pause();
      await merkleClaim.connect(owner).unpause();

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(merkleClaim.connect(users.user1).claim(amount, proof))
        .to.emit(merkleClaim, "Claimed");
    });
  });

  // ============================================
  // CAN CLAIM TESTS
  // ============================================
  describe("canClaim", function () {
    it("Should return true for eligible unclaimed user during window", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      expect(await merkleClaim.canClaim(users.user1.address, amount, proof)).to.be.true;
    });

    it("Should return false before claim window", async function () {
      const { merkleClaim, users, proofs } = await loadFixture(deployFixture);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      expect(await merkleClaim.canClaim(users.user1.address, amount, proof)).to.be.false;
    });

    it("Should return false after claim window", async function () {
      const { merkleClaim, users, proofs, claimEndTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimEndTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      expect(await merkleClaim.canClaim(users.user1.address, amount, proof)).to.be.false;
    });

    it("Should return false if already claimed", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await merkleClaim.connect(users.user1).claim(amount, proof);

      expect(await merkleClaim.canClaim(users.user1.address, amount, proof)).to.be.false;
    });

    it("Should return false for invalid proof", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount } = proofs[userAddress];

      expect(await merkleClaim.canClaim(users.user1.address, amount, [ethers.ZeroHash])).to.be.false;
    });

    it("Should return false for non-eligible address", async function () {
      const { merkleClaim, nonEligible, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      expect(
        await merkleClaim.canClaim(nonEligible.address, ethers.parseEther("100"), [ethers.ZeroHash])
      ).to.be.false;
    });
  });

  // ============================================
  // OWNER FUNCTIONS TESTS
  // ============================================
  describe("Owner Functions", function () {
    describe("setMerkleRoot", function () {
      it("Should allow owner to update merkle root", async function () {
        const { merkleClaim, owner, merkleRoot } = await loadFixture(deployFixture);
        
        const newRoot = ethers.keccak256(ethers.toUtf8Bytes("new root"));
        
        await expect(merkleClaim.connect(owner).setMerkleRoot(newRoot))
          .to.emit(merkleClaim, "MerkleRootUpdated")
          .withArgs(merkleRoot, newRoot);

        expect(await merkleClaim.merkleRoot()).to.equal(newRoot);
      });

      it("Should revert if non-owner tries to update merkle root", async function () {
        const { merkleClaim, users } = await loadFixture(deployFixture);
        
        const newRoot = ethers.keccak256(ethers.toUtf8Bytes("new root"));
        
        await expect(
          merkleClaim.connect(users.user1).setMerkleRoot(newRoot)
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });
    });

    describe("setFundingWallet", function () {
      it("Should allow owner to update funding wallet", async function () {
        const { merkleClaim, owner, fundingWallet, nonEligible } = await loadFixture(deployFixture);
        
        await expect(merkleClaim.connect(owner).setFundingWallet(nonEligible.address))
          .to.emit(merkleClaim, "FundingWalletUpdated")
          .withArgs(fundingWallet.address, nonEligible.address);

        expect(await merkleClaim.fundingWallet()).to.equal(nonEligible.address);
      });

      it("Should revert if new funding wallet is zero address", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        await expect(
          merkleClaim.connect(owner).setFundingWallet(ethers.ZeroAddress)
        ).to.be.revertedWithCustomError(merkleClaim, "ZeroAddress");
      });

      it("Should revert if non-owner tries to update funding wallet", async function () {
        const { merkleClaim, users, nonEligible } = await loadFixture(deployFixture);
        
        await expect(
          merkleClaim.connect(users.user1).setFundingWallet(nonEligible.address)
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });
    });

    describe("setClaimWindow", function () {
      it("Should allow owner to update claim window", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        const currentTime = await time.latest();
        const newStart = currentTime + ONE_DAY * 2;
        const newEnd = currentTime + ONE_WEEK * 2;
        
        await expect(merkleClaim.connect(owner).setClaimWindow(newStart, newEnd))
          .to.emit(merkleClaim, "ClaimWindowUpdated")
          .withArgs(newStart, newEnd);

        expect(await merkleClaim.claimStartTime()).to.equal(newStart);
        expect(await merkleClaim.claimEndTime()).to.equal(newEnd);
      });

      it("Should revert if start >= end", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        const currentTime = await time.latest();
        
        await expect(
          merkleClaim.connect(owner).setClaimWindow(currentTime + ONE_WEEK, currentTime + ONE_DAY)
        ).to.be.revertedWithCustomError(merkleClaim, "InvalidTimeWindow");
      });

      it("Should revert if non-owner tries to update claim window", async function () {
        const { merkleClaim, users } = await loadFixture(deployFixture);
        
        const currentTime = await time.latest();
        
        await expect(
          merkleClaim.connect(users.user1).setClaimWindow(currentTime + ONE_DAY, currentTime + ONE_WEEK)
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });
    });

    describe("pause/unpause", function () {
      it("Should allow owner to pause", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        await merkleClaim.connect(owner).pause();
        expect(await merkleClaim.paused()).to.be.true;
      });

      it("Should allow owner to unpause", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        await merkleClaim.connect(owner).pause();
        await merkleClaim.connect(owner).unpause();
        expect(await merkleClaim.paused()).to.be.false;
      });

      it("Should revert if non-owner tries to pause", async function () {
        const { merkleClaim, users } = await loadFixture(deployFixture);
        
        await expect(
          merkleClaim.connect(users.user1).pause()
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });

      it("Should revert if non-owner tries to unpause", async function () {
        const { merkleClaim, owner, users } = await loadFixture(deployFixture);
        
        await merkleClaim.connect(owner).pause();
        
        await expect(
          merkleClaim.connect(users.user1).unpause()
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });
    });

    describe("emergencyWithdraw", function () {
      it("Should allow owner to withdraw tokens sent to contract", async function () {
        const { merkleClaim, token, owner, nonEligible } = await loadFixture(deployFixture);
        
        const amount = ethers.parseEther("100");
        await token.mint(await merkleClaim.getAddress(), amount);

        const balanceBefore = await token.balanceOf(nonEligible.address);
        
        await merkleClaim.connect(owner).emergencyWithdraw(amount, nonEligible.address);
        
        const balanceAfter = await token.balanceOf(nonEligible.address);
        expect(balanceAfter - balanceBefore).to.equal(amount);
      });

      it("Should revert if recipient is zero address", async function () {
        const { merkleClaim, owner } = await loadFixture(deployFixture);
        
        await expect(
          merkleClaim.connect(owner).emergencyWithdraw(100, ethers.ZeroAddress)
        ).to.be.revertedWithCustomError(merkleClaim, "ZeroAddress");
      });

      it("Should revert if non-owner tries to withdraw", async function () {
        const { merkleClaim, users, nonEligible } = await loadFixture(deployFixture);
        
        await expect(
          merkleClaim.connect(users.user1).emergencyWithdraw(100, nonEligible.address)
        ).to.be.revertedWithCustomError(merkleClaim, "OwnableUnauthorizedAccount");
      });
    });
  });

  // ============================================
  // EDGE CASES
  // ============================================
  describe("Edge Cases", function () {
    it("Should work at exact start time", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(merkleClaim.connect(users.user1).claim(amount, proof))
        .to.emit(merkleClaim, "Claimed");
    });

    it("Should work at exact end time", async function () {
      const { merkleClaim, users, proofs, claimEndTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimEndTime);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(merkleClaim.connect(users.user1).claim(amount, proof))
        .to.emit(merkleClaim, "Claimed");
    });

    it("Should fail one second after end time", async function () {
      const { merkleClaim, users, proofs, claimEndTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimEndTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      await expect(
        merkleClaim.connect(users.user1).claim(amount, proof)
      ).to.be.revertedWithCustomError(merkleClaim, "ClaimWindowEnded");
    });

    it("Should handle zero amount allocations", async function () {
      // This tests that the merkle tree validation correctly handles edge cases
      const { merkleClaim, users, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      // Try to claim zero amount with invalid proof
      await expect(
        merkleClaim.connect(users.user1).claim(0, [ethers.ZeroHash])
      ).to.be.revertedWithCustomError(merkleClaim, "InvalidProof");
    });

    it("Should handle very large allocations", async function () {
      const [owner, fundingWallet, user] = await ethers.getSigners();
      
      // Deploy new token and contract with large allocation
      const MockERC20 = await ethers.getContractFactory("MockERC20");
      const token = await MockERC20.deploy("Big Token", "BIG", 18);
      
      const largeAmount = ethers.parseEther("1000000000"); // 1 billion tokens
      await token.mint(fundingWallet.address, largeAmount);

      // Create tree with large allocation
      const values = [[user.address.toLowerCase(), largeAmount.toString()]];
      const tree = StandardMerkleTree.of(values, ["address", "uint256"]);

      const currentTime = await time.latest();
      const ERC20MerkleClaim = await ethers.getContractFactory("ERC20MerkleClaim");
      const merkleClaim = await ERC20MerkleClaim.deploy(
        await token.getAddress(),
        fundingWallet.address,
        tree.root,
        currentTime + 1,
        currentTime + ONE_WEEK
      );

      await token.connect(fundingWallet).approve(await merkleClaim.getAddress(), largeAmount);
      await time.increaseTo(currentTime + 2);

      const proof = tree.getProof(0);
      await expect(merkleClaim.connect(user).claim(largeAmount, proof))
        .to.emit(merkleClaim, "Claimed")
        .withArgs(user.address, largeAmount);

      expect(await token.balanceOf(user.address)).to.equal(largeAmount);
    });
  });

  // ============================================
  // GAS OPTIMIZATION TESTS
  // ============================================
  describe("Gas Usage", function () {
    it("Should report gas for claim", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      const tx = await merkleClaim.connect(users.user1).claim(amount, proof);
      const receipt = await tx.wait();
      
      console.log(`Gas used for claim: ${receipt.gasUsed.toString()}`);
      
      // Ensure gas is reasonable (adjust threshold as needed)
      expect(receipt.gasUsed).to.be.lt(150000);
    });

    it("Should report gas for canClaim view function", async function () {
      const { merkleClaim, users, proofs, claimStartTime } = await loadFixture(deployFixture);
      
      await time.increaseTo(claimStartTime + 1);

      const userAddress = users.user1.address.toLowerCase();
      const { amount, proof } = proofs[userAddress];

      // Estimate gas for view function
      const gasEstimate = await merkleClaim.canClaim.estimateGas(users.user1.address, amount, proof);
      
      console.log(`Gas estimate for canClaim: ${gasEstimate.toString()}`);
      
      // View functions should be cheap
      expect(gasEstimate).to.be.lt(50000);
    });
  });
});
