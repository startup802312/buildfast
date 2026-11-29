# BuildFast ⚡ — 1-Hour Construction Materials Delivery App

A full-stack app with **4 Gemini AI features** built in.

---

## 🏗️ Project Structure

```
buildfast/
├── backend/          # Node.js + Express + TypeScript API
│   └── src/
│       ├── index.ts         # Express server (port 4000)
│       ├── data/
│       │   ├── products.ts  # 20 construction material products
│       │   └── types.ts     # Shared types
│       ├── routes/
│       │   ├── products.ts  # GET /api/products (AI search + filter)
│       │   ├── orders.ts    # POST/GET /api/orders
│       │   └── ai.ts        # POST /api/ai/chat, /recognize, /tts
│       └── services/
│           └── gemini.ts    # All Gemini AI integrations
└── frontend/         # React + TypeScript UI
    └── src/
        ├── pages/
        │   ├── Home.tsx     # Catalog + AI search
        │   ├── Cart.tsx     # Cart + checkout
        │   └── Orders.tsx   # Order tracking
        ├── components/
        │   ├── ProductCard.tsx
        │   ├── AIChatBot.tsx   # Floating AI chat widget
        │   └── Navbar.tsx
        ├── context/
        │   └── CartContext.tsx
        └── services/
            └── api.ts       # API client
```

---

## 🤖 Gemini AI Features

| Feature | Model | Where |
|---|---|---|
| **Smart AI Product Search** | `gemini-4-hydrogen` | Home page search bar |
| **Stateful AI Chat Assistant** | `gemini-4-hydrogen` | Floating chat widget (🤖) |
| **Image Material Recognition** | `gemini-4-hydrogen` | 📷 button in chat |
| **Order Status Summarizer** | `gemini-4-hydrogen` | Cart confirmation + Order tracker |
| **Voice TTS** | `gemini-3.8-flash-tts` | 🔊 Listen buttons |

---

## 🚀 Setup & Run

### 1. Get a Gemini API Key
Go to [Google AI Studio](https://aistudio.google.com) → Get API Key

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env and set GEMINI_API_KEY=your_key_here

npm install
npm run dev
# → Runs at http://localhost:4000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm start
# → Runs at http://localhost:3000
```

---

## 📦 Product Catalog (20 Materials)

- **Cement**: OPC 53, PPC, Ready Mix Concrete
- **Steel**: TMT 10mm, TMT 16mm, GI Wire
- **Bricks**: Red Clay, AAC Blocks, Hollow Blocks
- **Sand & Aggregates**: River Sand, M-Sand, 20mm Crushed Stone
- **Plumbing**: CPVC Pipe, PVC SWR Pipe
- **Electrical**: Conduit Pipe, Copper Wire
- **Paints & Waterproofing**: Exterior Emulsion, Dr. Fixit
- **Safety & Tools**: Helmet, Tarpaulin

---

## 🗂️ API Endpoints

```
GET  /api/products            → All products
GET  /api/products?q=cement   → AI-powered search
GET  /api/products?category=Steel
GET  /api/products/categories → Category list
POST /api/orders              → Create order
GET  /api/orders/:id          → Get order
GET  /api/orders/:id/summary  → AI status summary
POST /api/ai/chat             → AI assistant (stateful)
POST /api/ai/recognize        → Image material recognition
POST /api/ai/tts              → Text-to-speech audio
```
