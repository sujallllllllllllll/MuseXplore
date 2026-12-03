# 🏛️ MuseXplore - Accessible Museum Guide System

[![React](https://img.shields.io/badge/Frontend-React_19_%2B_Vite-61DAFB?logo=react)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI_v2.1-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![MediaPipe](https://img.shields.io/badge/AI_Vision-Google_MediaPipe-FF6F00?logo=google)](https://ai.google.dev/edge/mediapipe/solutions/guide)
[![TailwindCSS](https://img.shields.io/badge/Styling-TailwindCSS_v3.4-38B2AC?logo=tailwindcss)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/Status-Production_Ready-success)]()

**MuseXplore** is a **premium, QR-first, and AI vision-enabled interactive guide** built for **Nehru Science Centre, Mumbai**. It provides museum visitors with an immersive, contactless, and multilingual exhibit experience. Visitors can scan physical QR codes or use hands-free camera gestures and Indian Sign Language (ISL) to explore exhibits with audio narration in **English**, **Hindi (हिंदी)**, and **Marathi (मराठी)**.

---

## ✨ Key Features & Highlights

### 🎯 1. Core Museum Guide & QR Navigation
* **QR-First Architecture**: Quick exhibit lookup via physical QR code scanning or built-in camera QR scanner (`jsQR`).
* **Multilingual Experience**: Instant switching between English, Hindi, and Marathi with localized exhibit titles, descriptions, and audio guides.
* **Dual Audio Engine**:
  * **Server-side Neural TTS**: Powered by **Microsoft Edge Neural AI Voices** (`edge-tts`) via `/api/tts` with realistic regional voices for English (`en-IN-NeerjaNeural`), Hindi (`hi-IN-SwaraNeural`), and Marathi (`mr-IN-AartiNeural`), with automatic `gTTS` fallback.
  * **Client Fallback**: Web Speech Synthesis API fallback for offline capability.
  * **Audio Guide Player**: Play, pause, stop controls with animated waveform, live status indicator, and automatic language-change reset.
* **Exhibit Image Lightbox**: High-resolution gallery viewer allowing visitors to tap hero images to expand and view fine details fullscreen.
* **Staff Portal (`/qr-codes`)**: Authenticated staff portal to generate/download print-ready branded QR cards, manage exhibits (Add/Delete) in SQLite, and view visitor/AI telemetry analytics.

### 🖐️ 2. Hands-Free AI Vision Subsystem
Control exhibit navigation and audio playback touchlessly via front-facing camera:
* **Gesture Control Mode**:
  * 🖐️ **Open Palm**: Play / Resume Audio Narration
  * ✊ **Closed Fist**: Pause Audio Narration
  * 👍 **Thumbs Up**: Navigate to Home Screen
  * ✌️ **Victory Sign**: Open Language Selection Modal
  * 👉 / 👈 **Swipe Right / Left**: Next or Previous Exhibit
* **Indian Sign Language (ISL) Accessibility Mode**:
  * ☝️ **Point**: Open Language Selector
  * 🛑 **Stop**: Pause Audio Guide
  * 👍 **Thumbs Up**: Navigate Home
  * 👋 **Wave**: Next Exhibit
* **Zero Initial Bundle Impact**: Dynamic lazy-loading of Google MediaPipe WASM and WebGL models.
* **Real-time Visual Feedback**: On-screen gesture indicators, confidence scores, and visual toast notifications.

### ♿ 3. Accessibility & UX First
* **Text Resizing**: On-the-fly text scale controls (`A+ / A-`) across all screens.
* **Contrast Modes**: Seamless Dark / High-Contrast mode toggling.
* **Responsive Layouts**: Optimized for mobile phones, tablets, kiosks, and desktops.

---

## 🛠️ Tech Stack

| Layer | Technology & Tools |
|---|---|
| **Frontend** | React 19, Vite, React Router DOM v7, TailwindCSS |
| **AI Subsystem** | Google MediaPipe Tasks Vision (`@mediapipe/tasks-vision` WASM/WebGL), `jsQR` |
| **Backend** | Python 3.12, FastAPI, Uvicorn, SQLite (WAL mode), Pillow (PIL), `qrcode`, `edge-tts`, `gTTS` |
| **Audio** | Server-side Microsoft Edge Neural AI streaming MP3 + Browser `SpeechSynthesis API` |
| **Security** | `@vitejs/plugin-basic-ssl` for local HTTPS camera access |

---

## 📁 Repository Structure

```text
Website/
├── backend/                        # Python FastAPI Backend
│   ├── data/
│   │   ├── exhibits.json           # Multilingual exhibit seed data
│   │   └── musexplore.db           # SQLite database (auto-created & seeded)
│   ├── services/
│   │   ├── qr_service.py           # Branded QR PNG generator & URL validation
│   │   └── tts_service.py          # Disk-cached Edge Neural TTS + gTTS fallback
│   ├── tests/
│   │   └── test_backend.py         # Automated backend API & unit tests
│   ├── auth.py                     # HMAC-SHA256 staff bearer authentication
│   ├── config.py                   # Environment-driven backend configuration
│   ├── database.py                 # SQLite persistence & analytics queries
│   ├── middleware.py               # Pure-ASGI rate limiter & security headers
│   ├── schemas.py                  # Pydantic v2 request/response schemas
│   ├── main.py                     # FastAPI server & endpoints
│   └── requirements.txt            # Python dependencies
│
├── frontend/                       # React + Vite Frontend
│   ├── public/                     # Static assets & icons
│   ├── src/
│   │   ├── components/             # Reusable UI (Header, AudioPlayer, QRScanner, Lightbox)
│   │   ├── context/                # AccessibilityContext (Theme, Text Scale)
│   │   ├── hooks/                  # Custom hooks (useSpeechSynthesis, etc.)
│   │   ├── modules/ai/             # AI Vision Subsystem
│   │   │   ├── components/         # AITogglePanel, GestureToast, CameraPIP, AIHelpModal
│   │   │   ├── core/               # CameraService, MediaPipeService, CommandDispatcher
│   │   │   ├── engines/            # GestureEngine, SignLanguageEngine
│   │   │   └── VisionContext.jsx   # Vision state & mode manager
│   │   ├── pages/                  # HomePage, ExhibitPage, QRManagementPage, StaffLoginPage
│   │   ├── services/               # API service layer (api.js)
│   │   ├── App.jsx                 # App routes and main shell
│   │   └── main.jsx                # App entry point
│   ├── package.json
│   └── vite.config.js              # Vite configuration (HTTPS & proxy setup)
│
├── AI_VISION_MODULE.md             # In-depth AI Vision architecture docs
├── DESIGN_SYSTEM.md                # UI design tokens & theme specifications
├── UPGRADE_SUMMARY.md              # Recent feature enhancement changelog
└── README.md                       # Project overview & documentation
```

---

## 🚀 Quick Start & Installation

### Prerequisites
* **Node.js** (v18.0.0 or higher)
* **Python** (v3.10 or higher)
* Webcam / Front Camera (for Gesture & QR functionality)

---

### Step 1: Set Up & Start Backend

1. Open a terminal and navigate to the `backend` folder:
   ```powershell
   cd backend
   ```

2. Create and activate a Python virtual environment:
   * **Windows (PowerShell)**:
     ```powershell
     python -m venv venv
     .\venv\Scripts\Activate.ps1
     ```
   * **Linux / macOS**:
     ```bash
     python3 -m venv venv
     source venv/bin/activate
     ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the FastAPI server:
   ```bash
   uvicorn main:app --reload
   ```
   *(Backend API will be live at `http://localhost:8000`)*

---

### Step 2: Set Up & Start Frontend

1. Open a new terminal and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install npm packages:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Access the application in your browser:
   * Local: `https://localhost:5173`
   * Network (Mobile testing): `https://<YOUR_LOCAL_IP>:5173`

> ⚠️ **Note on Camera Permissions & HTTPS**:
> Modern web browsers require a **Secure Context (HTTPS)** to grant camera access for gesture recognition and QR scanning. The Vite frontend uses `@vitejs/plugin-basic-ssl` to serve HTTPS locally. When opening the app for the first time, click **"Advanced" -> "Proceed to localhost (unsafe)"** to accept the self-signed developer certificate.

---

## 🔌 API Endpoints Summary

The backend FastAPI application exposes the following endpoints:

| Endpoint | Method | Auth | Description |
|---|---|---|---|
| `/` | `GET` | Public | API Health Banner |
| `/health` | `GET` | Public | Database, exhibit count, and TTS cache health check |
| `/api/auth/login` | `POST` | Public | Exchange staff credentials for a bearer token |
| `/api/exhibits` | `GET` | Public | List all exhibits with summary info |
| `/api/exhibits` | `POST` | Staff | Create a new exhibit |
| `/api/exhibits/{exhibit_id}` | `GET` | Public | Get complete exhibit details (multilingual) |
| `/api/exhibits/{exhibit_id}` | `PUT` / `DELETE` | Staff | Update or delete an exhibit |
| `/api/exhibits/{exhibit_id}/qr` | `GET` | Public | Download branded high-resolution QR card PNG |
| `/api/qr-codes` | `GET` | Public | List all exhibits with generated QR image URLs |
| `/api/tts` | `GET` | Public | Stream disk-cached MP3 audio in `en`, `hi`, or `mr` |
| `/api/analytics/events` | `POST` | Public | Record visitor/AI telemetry event |
| `/api/analytics/summary` | `GET` | Staff | Aggregated visitor, language, and exhibit analytics |

---

## 📲 Staff QR Code & Exhibit Management

Museum staff sign in via the dedicated login screen before accessing QR code generation, exhibit CRUD, or analytics:

1. Navigate directly to `https://localhost:5173/login` (not shown in the visitor UI; unauthenticated visits to `/qr-codes` also redirect to `/login`).
2. Sign in with staff credentials to unlock **QR Code Generation**, **Visitor Analytics**, and **Exhibit CMS (Add / Delete)** at `/qr-codes`.
2. Enter the deployment domain (e.g. `https://192.168.1.100:5173`).
3. Click **Generate QR Cards** or download individual exhibit QR cards.
4. Each card includes:
   * High-contrast QR code target encoding the exhibit URL
   * Museum Branding (Nehru Science Centre / MuseXplore)
   * Exhibit ID & Title
   * Action prompt ("Scan to explore")

---

## 🔒 Privacy & Security

* **100% Client-Side Processing**: Camera frames used for hand landmark tracking and gesture recognition are processed entirely in browser memory using WebGL/WASM.
* **No Video Recording or Uploads**: Video streams are never recorded, cached, or transmitted to any server.
* **On-Demand Camera Activation**: Front camera activates ONLY when the visitor explicitly turns on Gesture Control (🖐️) or ISL Mode (🤟), and shuts down immediately when turned off.

---

## 📚 Additional Documentation

* 📖 **[AI_VISION_MODULE.md](AI_VISION_MODULE.md)**: Deep dive into the MediaPipe vision engine pipeline and gesture recognition algorithms.
* 🎨 **[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)**: Color palettes, typography hierarchy, button states, and accessibility standards.
* 📝 **[UPGRADE_SUMMARY.md](UPGRADE_SUMMARY.md)**: Breakdown of structural, UI, and performance enhancements.

---

**Developed for Nehru Science Centre, Mumbai** 🏛️✨
