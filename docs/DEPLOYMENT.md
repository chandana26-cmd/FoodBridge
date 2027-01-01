# FoodBridge — Deployment Guide (Production)

FoodBridge runs locally on Windows with MongoDB Compass right now. Follow these 4 steps when you are ready to deploy online.

## 1. Database — MongoDB Atlas (Free Tier)
1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and allow network access (or your backend host's IP).
3. Copy your connection string:
   ```env
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/foodbridge
   ```
4. *(Optional)* Paste the same URI into **MongoDB Compass** to inspect cloud data.
5. Run `npm run seed` once locally with that Atlas URI to populate demo accounts.

## 2. Backend — Render / Railway / Fly.io
- **Root directory:** `server`
- **Build command:** `npm install`
- **Start command:** `npm start`
- **Environment variables:**
  | Variable | Example Value |
  | --- | --- |
  | `PORT` | `5000` (or injected automatically by host) |
  | `MONGO_URI` | `mongodb+srv://...` |
  | `JWT_SECRET` | Strong 32+ char random string |
  | `JWT_EXPIRES_IN` | `7d` |
  | `CLIENT_URL` | `https://your-foodbridge.vercel.app` |

> **Important note on uploads:** Local disk storage (`server/uploads/`) resets on ephemeral cloud containers. For production persistence, swap Multer's `diskStorage` for **Cloudinary** or **AWS S3** in `server/src/middleware/upload.js`.

## 3. Frontend — Vercel / Netlify
- **Root directory:** `client`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variables:**
  | Variable | Example Value |
  | --- | --- |
  | `VITE_API_URL` | `https://your-backend.onrender.com/api` |

> Also add a SPA fallback rewrite so direct refreshes on `/donor`, `/ngo`, `/admin`, `/pickups` load `index.html` (on Vercel: `vercel.json` with `rewrites: [{ "source": "/(.*)", "destination": "/" }]`).

## 4. Pre-Launch Checklist
- [ ] Run `cd server && npm test` — confirm `7/7` integration tests pass.
- [ ] Run `cd client && npm run build` — confirm zero build errors.
- [ ] Rotate `JWT_SECRET` and remove/disable demo passwords if opening publicly.
- [ ] Verify `CLIENT_URL` matches your deployed frontend origin (no trailing slash).
