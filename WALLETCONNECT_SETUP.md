# WalletConnect Setup Guide

## Why You Need This

The previous code used a demo WalletConnect Project ID (`"demo"`), which causes connection failures. You need your own Project ID for WalletConnect to work properly.

## Quick Setup (5 minutes)

### Step 1: Create a WalletConnect Account
1. Go to https://cloud.walletconnect.com
2. Click "Sign Up" or "Get Started"
3. Create an account (can use GitHub, email, etc.)

### Step 2: Create a New Project
1. Once logged in, click "Create New Project"
2. Fill in project details:
   - **Project Name**: "Work Chain" (or your preferred name)
   - **Homepage URL**: Your deployment URL (or `http://localhost:5173` for development)
   - **Project Description**: "Professional hiring infrastructure for Web3"
3. Click "Create"

### Step 3: Get Your Project ID
1. You'll see your new project dashboard
2. Look for **"Project ID"** - it's a long string like:
   ```
   a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6
   ```
3. Click the copy icon to copy it

### Step 4: Add to Your .env File
1. Open the `.env` file in the root of your project
2. Find this line:
   ```env
   VITE_WALLETCONNECT_PROJECT_ID="your_project_id_here"
   ```
3. Replace `your_project_id_here` with your actual Project ID:
   ```env
   VITE_WALLETCONNECT_PROJECT_ID="a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
   ```
4. Save the file

### Step 5: Restart Your Dev Server
```bash
# Stop the current server (Ctrl+C)
# Start it again
bun run dev
```

## Testing WalletConnect

1. Open your app in a browser
2. Click "Connect Wallet"
3. Select "WalletConnect"
4. A QR code should appear
5. Scan with your mobile wallet (MetaMask, Rainbow, Trust, etc.)
6. Approve the connection

## Troubleshooting

### ❌ Error: "Invalid Project ID"
- Make sure you copied the Project ID correctly
- Check for extra spaces or missing characters
- Verify the `.env` file is in the root directory

### ❌ Error: "WalletConnect is not defined"
- Restart your dev server after editing `.env`
- Clear browser cache and reload

### ❌ QR code doesn't show
- Check browser console for errors
- Verify your Project ID is valid
- Make sure you're using HTTPS (required in production)

### ❌ Connection times out
- Check your internet connection
- Make sure the wallet app is updated
- Try a different wallet

## WalletConnect Dashboard Features

In your WalletConnect dashboard, you can:
- See connection analytics
- Monitor active sessions
- Add multiple domains
- Configure allowed chains
- Set up webhooks (optional)

## Production Checklist

Before deploying to production:
- [ ] Create a production WalletConnect project (separate from dev)
- [ ] Add your production domain to "Allowed Origins"
- [ ] Use HTTPS (required for WalletConnect)
- [ ] Test on mobile devices
- [ ] Monitor analytics in WalletConnect dashboard

## Free vs Paid Plans

**Free Plan Includes:**
- Unlimited wallet connections
- Basic analytics
- Community support
- Perfect for MVP/beta

**Paid Plans Include:**
- Advanced analytics
- Priority support
- Custom branding
- Higher rate limits

For most projects, the free plan is sufficient to start!

## Additional Resources

- [WalletConnect Docs](https://docs.walletconnect.com/)
- [RainbowKit Docs](https://www.rainbowkit.com/)
- [wagmi Docs](https://wagmi.sh/)

## Need Help?

- WalletConnect Discord: https://discord.gg/walletconnect
- RainbowKit GitHub: https://github.com/rainbow-me/rainbowkit

---

**Important**: Keep your Project ID safe but note that it's not a secret key. It's designed to be used in client-side code. The actual security comes from wallet signatures, not the Project ID.
