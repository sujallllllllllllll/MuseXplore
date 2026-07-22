# MuseXplore - Accessible Museum Guide System

A **premium, QR-first** web application for Nehru Science Centre that provides visitors with an immersive, multilingual exhibit experience. Scan QR codes near exhibits to instantly access audio-guided content in English, Hindi, and Marathi.

## ✨ Recent Upgrade

The application has been transformed into a **production-ready museum experience** with:
- 📷 Custom `jsQR` scanner (replaced deprecated HTML5-QRCode) for smooth, secure camera access.
- 🖼️ **Immersive Image Lightbox**: Tap hero images to expand them in a fullscreen gallery modal.
- 🧭 **Contextual Navigation**: "Next" and "Previous" exhibit smart links at the bottom of the page.
- 📱 Local Network Mobile Ready (Uses `basic-ssl` to allow camera permissions over local WiFi).
- ♿ True responsive text scaling (Tailwind `rem` root adjustments).
- 🎨 Premium UI with smooth micro-interactions, dark mode, and glassmorphism.

**See [UPGRADE_SUMMARY.md](UPGRADE_SUMMARY.md) for detailed changes**

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + TailwindCSS |
| Backend | Python FastAPI |
| Data | Local JSON files |
| Audio | Browser SpeechSynthesis API |

## Quick Start

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

Backend runs at `http://localhost:8000`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `https://localhost:5173` (Uses basic-ssl for secure context needed for camera access).

The frontend proxies `/api/*` requests to the backend automatically.

> **Testing on Mobile:** To test on your phone, find your local IP address (e.g., `192.168.1.5`). Access the site on your phone via `https://192.168.1.5:5173`. Accept the "Not Private" certificate warning. This ensures the camera works perfectly over the local network!

### 3. Generate QR Codes

Access the Staff Portal at `/qr-management` in your browser (e.g., `https://localhost:5173/qr-management`) to create QR codes for exhibits:
1. Enter exhibit ID
2. Select deployment URL
3. Generate and download QR code
4. Print and place near physical exhibits

## Features

### Core Experience
- 🎯 **QR-First Design**: Native Python-generated backend QR Codes with Staff Portal (`/qr-management`).
- 📷 **Live Custom Scanner**: Uses `jsQR` via native `getUserMedia` APIs, completely dependency-free.
- 🌐 **Multilingual**: English, Hindi, and Marathi with smooth language switching.
- 🖼️ **Interactive Exhibits**: Immersive image lightboxes, contextual next/prev navigation.
- 🔊 **Audio Narration**: Built-in audio guide with sticky player.
- ♿ **Accessibility**: True variable root font-scaling (`A+ / A-`), dark mode, and auto-play audio.
- 📡 **Network Resilient**: Works on local network IPs, fully responsive layout.

## Project Structure

```
Website/
├── backend/
│   ├── main.py              # FastAPI server
│   ├── data/exhibits.json   # Exhibit data (multilingual)
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/      # UI components
│   │   ├── context/         # Accessibility context
│   │   ├── hooks/           # SpeechSynthesis hook
│   │   ├── pages/           # Home + Exhibit pages
│   │   └── services/        # API layer with caching
│   └── ...
├── README.md                # This file
├── UPGRADE_SUMMARY.md       # Detailed upgrade documentation
└── DESIGN_SYSTEM.md         # Design system reference
```

## Documentation

- **[UPGRADE_SUMMARY.md](UPGRADE_SUMMARY.md)** - Complete list of enhancements
- **[DESIGN_SYSTEM.md](DESIGN_SYSTEM.md)** - Colors, typography, animations, patterns

## How to Use

### For Visitors (Production)
1. **Scan QR Code**: Point your phone camera at the QR code on any exhibit panel
2. **Or Use In-App Scanner**: Click the "Scan QR" button in the header
3. **View Exhibit**: Instantly access exhibit information with audio guide
4. **Select Language**: Choose English, Hindi, or Marathi
5. **Play Audio**: Listen to narration with play/pause controls
6. **Scan Next**: Move to another exhibit and scan its QR code

### For Testing (Development)
1. **Homepage**: Click "Scan QR Code Now" button
2. **Camera Access**: Allow camera permissions when prompted
3. **Scan QR**: Point camera at generated QR code
4. **Or Browse**: Click any exhibit card in demo mode

## Browser Support

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

### Audio Language Support

**English & Hindi:** Work on most systems with default TTS voices.

**Marathi:** The app uses default voices. On some OS/devices, Marathi TTS might not be fully supported natively. 
> *Note for Production:* It is recommended to transition to pre-recorded `.mp3` audio files to guarantee consistent playback quality for Marathi.

## Performance

- Page load: <1s (with backend)
- Animation frame rate: 60fps
- GPU-accelerated animations
- Smooth scrolling on mobile

## Deployment & Roadmap

The application is functionally complete and **ready for final deployment**.

**Upcoming Tasks (Roadmap):**
1. **Content:** Finalize `exhibits.json` with all real exhibit data from Nehru Science Centre.
2. **Audio:** Implement pre-recorded audio for consistent multi-language support.
3. **Deployment:** Deploy the frontend (Vercel/Netlify) and backend (Render/AWS).
4. **Operations:** Print and physically install QR codes at the exhibits.

---

**Built with ❤️ for Nehru Science Centre, Mumbai**
