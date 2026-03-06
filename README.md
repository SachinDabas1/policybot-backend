# 🤖 PolicyBot Backend API

Insurance policy capture chatbot backend — Node.js + Express + MongoDB Atlas + Google Sheets.

---

## 📁 Project Structure

```
policybot-backend/
├── config/
│   ├── db.js              # MongoDB Atlas connection
│   └── googleSheets.js    # Google Sheets sync service
├── controllers/
│   └── policyController.js # All business logic
├── models/
│   └── Policy.js          # Mongoose schema
├── routes/
│   └── policyRoutes.js    # API routes
├── .env.example           # Environment variables template
├── server.js              # Entry point
└── package.json
```

---

## 🚀 Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` and fill in:
- `MONGODB_URI` — your MongoDB Atlas connection string
- `GOOGLE_SHEET_ID` — your Google Sheet ID (optional)
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` — service account email (optional)
- `GOOGLE_PRIVATE_KEY` — service account private key (optional)

### 3. MongoDB Atlas Setup
1. Go to [MongoDB Atlas](https://cloud.mongodb.com)
2. Create a free cluster
3. Click **Connect → Connect your application**
4. Copy the connection string and paste into `MONGODB_URI` in `.env`
5. Replace `<password>` with your actual password

### 4. Run the Server
```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

---

## 📡 API Endpoints

### Base URL: `http://localhost:5000`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Health check |
| POST | `/api/policies` | Create a new policy |
| GET | `/api/policies` | Get all policies (paginated) |
| GET | `/api/policies/:id` | Get single policy |
| PUT | `/api/policies/:id` | Update policy |
| DELETE | `/api/policies/:id` | Delete policy |
| GET | `/api/policies/stats` | Dashboard stats |
| GET | `/api/policies/export/excel` | Download Excel file |

---

## 📋 Create Policy — Request Body

```json
{
  "customerName": "Rahul Sharma",
  "number": "9876543210",
  "registrationNumber": "MH12AB1234",
  "policyNumber": "POL-2024-001",
  "policyStartDate": "2024-01-01",
  "policyEndDate": "2025-01-01",
  "vehicleType": "CAR",
  "premium": 12500
}
```

**Vehicle Types:** `TW` | `CAR` | `GCV` | `PCV` | `MISC`

---

## 🔍 Query Params — Get All Policies

```
GET /api/policies?page=1&limit=20&vehicleType=CAR&search=Rahul&sortBy=createdAt&order=desc
```

---

## 📊 Export Excel

```
GET /api/policies/export/excel
GET /api/policies/export/excel?vehicleType=CAR
GET /api/policies/export/excel?startDate=2024-01-01&endDate=2024-12-31
```

---

## 🌐 Google Sheets Setup (Optional)

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a project → Enable **Google Sheets API**
3. Create a **Service Account** → Download JSON key
4. Copy `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
5. Copy `private_key` → `GOOGLE_PRIVATE_KEY`
6. Share your Google Sheet with the service account email (Editor access)
7. Copy Sheet ID from URL → `GOOGLE_SHEET_ID`

---

## 🚢 Deploy to Render

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your repo
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Add all environment variables from `.env`

---

## 🛠 Tech Stack

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas (Mongoose ODM)
- **Sheets Integration:** Google Sheets API v4
- **Excel Export:** SheetJS (xlsx)
- **Environment:** dotenv
