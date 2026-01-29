# Nova Appointment Voice Agent - Frontend

This is the frontend application for **Nova**, the AI Voice Agent. It provides a modern, interactive interface for users to connect with the voice agent, visualize the conversation state, and manage appointments.

Built with [React](https://react.dev/), [Vite](https://vitejs.dev/), [Tailwind CSS](https://tailwindcss.com/), and [LiveKit Components](https://docs.livekit.io/components-react/).

## ✨ Features

- **Interactive Voice Interface**: customized UI for connecting to the agent.
- **Real-time Visualization**: Audio visualizers and state indicators (Listening, Speaking, Processing).
- **Responsive Design**: Modern, "Apple-dark" aesthetic that works across devices.
- **LiveKit Integration**: Handles WebRTC connections, room management, and media handling seamlessly.

## 🛠 Tech Stack

- **Framework**: React 19
- **Build Tool**: Vite
- **Styling**: Tailwind CSS + Framer Motion (for animations)
- **WebRTC**: LiveKit Client SDK + LiveKit Components

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- The Backend server running (for token generation)

### Installation

1. **Clone the repository**:
   ```bash
   git clone <repository_url>
   cd AI-Voice-Agent-Frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configuration**:
   Create a `.env` file in the root directory:
   ```env
   VITE_LIVEKIT_URL=wss://your-project.livekit.cloud
   VITE_BACKEND_URL=http://localhost:8000
   ```
   *(Note: The `token` is typically fetched from the backend, so ensure `VITE_BACKEND_URL` points to your running Python server).*

### Running the App

Start the development server:

```bash
npm run dev
```

- Open `http://localhost:5173` in your browser.
- Click "Start Conversation" to connect to the agent.

## 📦 Building for Production

To create a production build:

```bash
npm run build
```

The output will be in the `dist/` directory, ready to be deployed to Vercel, Netlify, or any static host.

## 📝 License

[MIT](LICENSE)
