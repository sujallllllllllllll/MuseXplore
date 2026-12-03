# MuseXplore - Unified AI Vision Subsystem

## Overview

The **Unified AI Vision Subsystem** introduces contactless, accessible interaction to **MuseXplore** via **Gesture-Based Interaction** and **Indian Sign Language (ISL) Recognition**.

Designed with **Clean Architecture** and **SOLID principles**, the module is completely decoupled from the existing app architecture. It executes **100% client-side** inside the browser using Google MediaPipe Tasks Vision (WASM + WebGL GPU acceleration), requiring **zero paid APIs, zero backend inference, and zero server costs**.

---

## Key Features

### 🖐️ 1. Gesture-Based Interaction
Enables visitors to navigate exhibits and control playback without touching the screen. Uses deterministic 3D hand landmark geometry.

| Gesture | Hand Pose | Application Action |
| :--- | :--- | :--- |
| **Open Palm** | 5 fingers extended | ▶ Play Audio Guide |
| **Closed Fist** | 5 fingers curled | ⏸ Pause Audio Guide |
| **Thumbs Up** | Thumb extended up, fingers curled | 🏠 Go Home |
| **Victory Sign** | Index + Middle extended | 🌐 Toggle Language Selector |
| **Swipe Right** | Wrist moving right horizontally | → Next Exhibit |
| **Swipe Left** | Wrist moving left horizontally | ← Previous Exhibit |

### 🤟 2. Indian Sign Language (ISL) Recognition
Provides inclusive interaction for visitors with hearing or speech impairments using ISL-inspired landmark pattern matching.

| ISL Sign | Landmark Pattern | Application Action |
| :--- | :--- | :--- |
| **Point** | Index finger pointing up | 🌐 Open Language Selector |
| **Stop** | Open palm facing camera | ⏸ Pause Audio Guide |
| **Thumbs Up** | Thumb extended up | 🏠 Go Home |
| **Wave** | Open palm with horizontal wave | → Next Exhibit |

---

## 🏗️ Architecture & Pipeline

```text
Camera Stream (getUserMedia)
          │
          ▼
MediaPipe Hand Landmarker (Single WASM Instance)
          │
          ▼
21 Hand Landmarks (3D Coordinates)
          │
          ├──────────────────────────┐
          ▼                          ▼
  Gesture Engine             Sign Language Engine
(Rule-Based Geometry)       (Landmark Pattern/ML)
          │                          │
          └───────────┬──────────────┘
                      ▼
             Command Dispatcher (Event Bus)
                      │
                      ▼
           React Application Actions
```

### Architecture Highlights
1. **Single Camera Stream & Model Instance:** Front camera captures frames once; MediaPipe extracts 21 landmarks once per frame (12 FPS throttled). Both engines reuse the same landmark array.
2. **Lazy Loading:** `@mediapipe/tasks-vision` and WASM binaries are imported dynamically (`await import(...)`) ONLY when a user turns on Gesture or ISL mode. Initial bundle impact is 0 KB.
3. **Decoupled Command Bus:** Engines publish `AI_COMMAND` events (`PLAY_AUDIO`, `NEXT_EXHIBIT`, etc.) to `CommandDispatcher.js`. The AI subsystem has zero direct dependency on React, routing, or speech synthesis APIs.
4. **Debounce & Cooldown Buffer:** Built-in `1200ms` cooldown per command + 3-frame stability confirmation prevents double-triggering or false positives.
5. **Page Visibility Protection:** Automatically pauses inference loops when the browser tab is hidden, saving battery and CPU.

---

## 📁 Directory Structure

```text
frontend/src/modules/ai/
├── core/
│   ├── constants.js          # Config parameters, thresholds, landmark indices
│   ├── CameraService.js      # getUserMedia lifecycle for front camera
│   ├── MediaPipeService.js   # Lazy singleton loader for HandLandmarker
│   └── CommandDispatcher.js  # Pub/Sub event bus with cooldown enforcer
├── engines/
│   ├── gesture/
│   │   └── GestureEngine.js  # 21-landmark geometric gesture classifier
│   ├── sign-language/
│   │   └── SignLanguageEngine.js # ISL pattern classifier
│   └── knn/
│       └── KnnClassifier.js  # Translation/Scale invariant 3D KNN classifier
├── hooks/
│   └── useAICommand.js       # Subscription hook for React components
├── components/
│   ├── AITogglePanel.jsx     # Header mode switcher (Touch / Gesture / ISL)
│   ├── GestureToast.jsx      # Glassmorphic visual confirmation toast
│   ├── CameraPIP.jsx         # Mirror camera preview visualizer canvas
│   └── AIHelpModal.jsx       # Interactive help guides for visitors
└── VisionContext.jsx         # Unified React Context & Orchestrator
```

---

## 🧪 Custom Machine Learning Laboratory (AI Lab)

To demonstrate core ML implementation expertise, the application includes a dedicated **AI Training Laboratory (`/ai-training`)**.

### How it Works:
1. **Mathematical Representation:** MediaPipe extracts 21 coordinates $P_i = (x_i, y_i, z_i)$.
2. **Translation Invariance:** The wrist point $P_0$ is set as the spatial origin. All joint locations are offset relative to the wrist: $P_i' = P_i - P_0$.
3. **Scale Invariance:** The vector coordinates are normalized by dividing by the palm size, represented by the distance from the wrist to the middle finger MCP joint ($P_9$): $P_i'' = P_i' / ||P_9 - P_0||$.
4. **KNN Classification:** When classifying, a **1-Nearest Neighbor (1-NN) Euclidean Distance Classifier** calculates the spatial similarity metric against trained template vectors. If the distance is below the threshold, classification is triggered with a confidence rating.
5. **Interactive Training:** Users can capture landmark states in real-time, name the sign, save it to browser-level local storage, and immediately test its live classification output in the visualizer console.

---


## 🚀 How to Test & Use

1. Launch the application:
   ```bash
   cd frontend
   npm run dev
   ```
2. Open `https://localhost:5173` (or local IP on mobile).
3. In the header bar, click **Gesture** (🖐️) or **ISL** (🤟).
4. Allow front camera permissions when prompted.
5. Open an exhibit page (e.g., `/exhibit/1`).
6. Perform any of the supported gestures in front of the front camera:
   - **Show Open Palm** ➔ Audio Guide starts playing.
   - **Show Closed Fist** ➔ Audio Guide pauses.
   - **Swipe Right in air** ➔ Navigates to Next Exhibit.
   - **Thumbs Up** ➔ Navigates to Homepage.

---

## 🔒 Privacy & Performance

- **Zero Cloud Transmission:** All video frame analysis happens inside local WebGL/WASM memory. No frames or camera data leave the device.
- **Resource Cleanup:** Disabling AI mode physically stops camera stream tracks and closes the MediaPipe WASM instance.
