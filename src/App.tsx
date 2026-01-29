import { useState, useCallback, useEffect } from 'react';
import { LiveKitRoom, RoomAudioRenderer, StartAudio } from '@livekit/components-react';
import { RoomEvent, DataPacket_Kind, RemoteParticipant, RemoteTrack, Track } from 'livekit-client';
import { Mic, Phone, X, Calendar, User, FileText, Loader2, DollarSign } from 'lucide-react';
import { AgentPacket, ToolPacket, SummaryPacket, CostPacket } from './types';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';

const SERVER_URL = "http://localhost:8000";

// --- COMPONENTS ---

function ConnectScreen({ onConnect, error }: { onConnect: () => void; error: string | null }) {
    return (
        <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center relative overflow-hidden font-sans selection:bg-purple-500/30">

            {/* Background Ambient Glow - Adds the "Apple" vibe */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-900/20 rounded-full blur-[120px] pointer-events-none" />

            {/* Main Content Container */}
            <div className="relative z-10 flex flex-col items-center gap-8 text-center px-4">

                {/* Visual Anchor: The "Sleeping" AI */}
                <div className="w-24 h-24 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center shadow-2xl shadow-purple-900/10 mb-4">
                    {/* Replace with your preferred icon */}
                    <Mic className="w-10 h-10 text-neutral-400" />
                </div>

                {/* Typography */}
                <div className="space-y-2 max-w-md">
                    <h1 className="text-4xl md:text-5xl font-semibold text-white tracking-tight">
                        Book an Appointment
                    </h1>
                    <p className="text-neutral-400 text-lg">
                        Speak naturally to check availability and schedule your visit.
                    </p>
                </div>


                {/* Error Message */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-red-400 bg-red-950/50 px-4 py-2 rounded-lg border border-red-900/50 text-sm"
                    >
                        {error}
                    </motion.div>
                )}

                {/* Primary Action Button */}
                <button
                    onClick={onConnect}
                    className="group relative px-8 py-4 bg-white text-black rounded-full font-medium text-lg shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)] hover:shadow-[0_0_40px_-5px_rgba(255,255,255,0.5)] transition-all duration-300 hover:-translate-y-1"
                >
                    <span className="flex items-center gap-2">
                        Start Conversation
                        {/* Arrow Icon */}
                        <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                        </svg>
                    </span>
                </button>
            </div>


        </div>
    );
}

const LOADING_MESSAGES = [
    "Connecting to Agent...",
    "Initializing secure connection...",
    "Getting them on call...",
    "Preparing the environment...",
    "Almost ready...",
    "Just a moment...",
    "Establishing video feed..."
];

function ActiveCall({ room, onLeave }: { room: any, onLeave: () => void }) {
    const [toolEvents, setToolEvents] = useState<(ToolPacket | CostPacket)[]>([]);
    const [agentVideoTrack, setAgentVideoTrack] = useState<RemoteTrack | null>(null);
    const [summaryData, setSummaryData] = useState<SummaryPacket | null>(null);
    const [isMicEnabled, setIsMicEnabled] = useState(room.localParticipant.isMicrophoneEnabled);
    const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);

    useEffect(() => {
        if (agentVideoTrack) return;
        const interval = setInterval(() => {
            setLoadingMsgIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
        }, 3000);
        return () => clearInterval(interval);
    }, [agentVideoTrack]);

    const toggleMic = async () => {
        const newState = !isMicEnabled;
        try {
            await room.localParticipant.setMicrophoneEnabled(newState);
            setIsMicEnabled(newState);
        } catch (e) {
            console.error("Failed to toggle mic", e);
            alert("Could not access microphone. Please check permissions.");
        }
    };

    // Listen for data packets
    useEffect(() => {
        if (!room) return;

        const onData = (payload: Uint8Array, _participant: RemoteParticipant | undefined, _kind: DataPacket_Kind) => {
            const str = new TextDecoder().decode(payload);
            try {
                const data = JSON.parse(str) as AgentPacket;
                if (data.type === "tool_call" || data.type === "cost") {
                    setToolEvents(prev => [data, ...prev]);
                } else if (data.type === "summary") {
                    setSummaryData(data);
                }
            } catch (e) {
                console.error("Failed to parse data", e);
            }
        };

        const onTrackSubscribed = (track: RemoteTrack, _pub: any, _participant: RemoteParticipant) => {
            if (track.kind === Track.Kind.Video) {
                setAgentVideoTrack(track);
            }
        };

        const onTrackUnsubscribed = (track: RemoteTrack) => {
            if (track === agentVideoTrack) setAgentVideoTrack(null);
        };

        // Debug Logs
        // Debug Logs
        // room.on(RoomEvent.Connected, () => console.log("Room Connected:", room.name));
        // room.on(RoomEvent.Disconnected, (r: any) => console.log("Room Disconnected:", r));
        // room.on(RoomEvent.Reconnecting, () => console.log("Room Reconnecting..."));
        room.on(RoomEvent.MediaDevicesError, (e: Error) => {
            console.error("Media Device Error:", e);
            alert("Microphone error: " + e.message);
        });

        // Sync Mic State
        const onLocalTrackPublished = (pub: any) => {
            if (pub.kind === Track.Kind.Audio) setIsMicEnabled(true);
        }
        const onLocalTrackUnpublished = (pub: any) => {
            if (pub.kind === Track.Kind.Audio) setIsMicEnabled(false);
        }
        room.localParticipant.on(RoomEvent.TrackPublished, onLocalTrackPublished);
        room.localParticipant.on(RoomEvent.TrackUnpublished, onLocalTrackUnpublished);

        // console.log("ActiveCall mounted. Room state:", room.state);
        setIsMicEnabled(room.localParticipant.isMicrophoneEnabled);

        // Check existing tracks
        room.remoteParticipants.forEach((p: RemoteParticipant) => {
            // console.log("Existing participant:", p.identity);
            Array.from(p.trackPublications.values()).forEach((pub: any) => {
                if (pub.track) {
                    // console.log("Existing track:", pub.track.kind);
                    if (pub.track.kind === Track.Kind.Video) {
                        setAgentVideoTrack(pub.track as RemoteTrack);
                    }
                }
            });
        });

        // Register global logs
        room.on(RoomEvent.DataReceived, onData);
        room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
        room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);

        return () => {
            room.off(RoomEvent.DataReceived, onData);
            room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
            room.off(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
            room.localParticipant.off(RoomEvent.TrackPublished, onLocalTrackPublished);
            room.localParticipant.off(RoomEvent.TrackUnpublished, onLocalTrackUnpublished);
        };
    }, [room, agentVideoTrack]);

    // Fix track attachment
    const attachVideo = useCallback((node: HTMLVideoElement | null) => {
        if (!node || !agentVideoTrack) return;
        agentVideoTrack.attach(node);
    }, [agentVideoTrack]);

    return (
        <div className="relative h-screen w-full bg-zinc-900 overflow-hidden flex flex-col md:flex-row">
            {/* Summary Overlay */}
            <AnimatePresence>
                {summaryData && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.9, y: 20 }}
                            animate={{ scale: 1, y: 0 }}
                            className="bg-zinc-900 border border-zinc-700 rounded-2xl max-w-2xl w-full p-8 shadow-2xl"
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-2xl font-bold text-white">Call Summary</h2>
                                <button onClick={() => setSummaryData(null)} className="text-zinc-500 hover:text-white"><X size={24} /></button>
                            </div>
                            <div className="prose prose-invert max-w-none">
                                <p className="text-zinc-300 whitespace-pre-line text-lg leading-relaxed">{summaryData.summary}</p>
                            </div>
                            <div className="mt-8 flex justify-end">
                                <button onClick={onLeave} className="bg-white text-black px-6 py-2 rounded-lg font-medium hover:bg-zinc-200">
                                    Close & Exit
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Avatar Area */}
            <div className="flex-1 relative flex items-center justify-center bg-black">
                {agentVideoTrack ? (
                    <video ref={attachVideo} className="w-full h-full object-cover video-container" />
                ) : (
                    <div className="flex flex-col items-center text-zinc-500 animate-pulse">
                        <div className="w-32 h-32 rounded-full bg-zinc-800 flex items-center justify-center mb-4">
                            <Loader2 className="w-10 h-10 animate-spin" />
                        </div>
                        <p>{LOADING_MESSAGES[loadingMsgIdx]}</p>
                    </div>
                )}

                {/* Overlay Controls */}
                <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4">
                    <button
                        onClick={toggleMic}
                        className={clsx(
                            "rounded-full p-4 backdrop-blur-md transition-all border",
                            isMicEnabled
                                ? "bg-white/10 hover:bg-white/20 text-white border-white/20"
                                : "bg-red-500/80 hover:bg-red-500 text-white border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse"
                        )}
                        title={isMicEnabled ? "Mute Microphone" : "Unmute Microphone"}
                    >
                        {isMicEnabled ? <Mic className="w-6 h-6" /> : <Mic className="w-6 h-6 text-white" />}
                        {!isMicEnabled && <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-black"></div>}
                    </button>

                    <button
                        onClick={onLeave}
                        className="bg-red-500/20 hover:bg-red-500/40 text-red-500 rounded-full p-4 backdrop-blur-md transition-all border border-red-500/30"
                    >
                        <Phone className="w-6 h-6 rotate-[135deg]" />
                    </button>
                </div>
            </div>

            {/* Sidebar / Tools Panel */}
            <div className="w-full md:w-96 bg-zinc-950/90 backdrop-blur-xl border-l border-white/10 p-6 overflow-y-auto z-10 flex flex-col gap-6">
                <div className="space-y-1">
                    <h2 className="text-xl font-semibold text-white">Live Activity</h2>
                    <p className="text-zinc-500 text-sm">Real-time agent actions</p>
                </div>

                <div className="space-y-4 flex-1">
                    <AnimatePresence>
                        {toolEvents.map((evt, i) => {
                            if (evt.type === 'cost') {
                                return (
                                    <motion.div
                                        key={evt.timestamp + i}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        className="bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-4 shadow-lg"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
                                                <DollarSign size={18} />
                                            </div>
                                            <div className="flex-1">
                                                <h3 className="text-sm font-medium text-emerald-200">
                                                    Session Cost: ${(evt as CostPacket).total.toFixed(4)}
                                                </h3>
                                                <p className="text-xs text-emerald-500/70 mt-1 mb-2">
                                                    {new Date(evt.timestamp).toLocaleTimeString()}
                                                </p>
                                                <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 mt-2 bg-black/20 p-2 rounded">
                                                    <div>LLM: ${(evt as CostPacket).breakup.llm.toFixed(4)}</div>
                                                    <div>STT: ${(evt as CostPacket).breakup.stt.toFixed(4)}</div>
                                                    <div>TTS: ${(evt as CostPacket).breakup.tts.toFixed(4)}</div>
                                                    <div>Transport: ${(evt as CostPacket).breakup.transport.toFixed(4)}</div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            }

                            // Tool Call Handling
                            return (
                                <motion.div
                                    key={evt.timestamp + i}
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0 }}
                                    className="bg-zinc-900/50 border border-white/10 rounded-xl p-4 shadow-lg"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className={clsx("p-2 rounded-lg",
                                            evt.tool === 'identify_user' ? "bg-blue-500/20 text-blue-400" :
                                                evt.tool === 'book_appointment' ? "bg-green-500/20 text-green-400" :
                                                    "bg-zinc-800 text-zinc-400"
                                        )}>
                                            {evt.tool === 'identify_user' && <User size={18} />}
                                            {evt.tool === 'book_appointment' && <Calendar size={18} />}
                                            {evt.tool === 'fetch_slots' && <Calendar size={18} />}
                                            {!['identify_user', 'book_appointment', 'fetch_slots'].includes(evt.tool) && <FileText size={18} />}
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-medium text-zinc-200 capitalize">
                                                {evt.tool.replace('_', ' ')}
                                            </h3>
                                            <p className="text-xs text-zinc-500 mt-1 mb-2">
                                                {new Date(evt.timestamp).toLocaleTimeString()}
                                            </p>
                                            <div className="text-sm text-zinc-300">
                                                <span className={clsx(
                                                    "inline-block px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider mr-2 font-bold",
                                                    evt.status === 'started' ? "bg-yellow-500/20 text-yellow-500" :
                                                        evt.status === 'completed' ? "bg-green-500/20 text-green-500" :
                                                            "bg-red-500/20 text-red-500"
                                                )}>
                                                    {evt.status}
                                                </span>
                                                {evt.details}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )
                        })}
                        {toolEvents.length === 0 && (
                            <div className="text-center py-10 text-zinc-600">
                                <p>No actions yet.</p>
                                <p className="text-sm mt-1">Speak to the agent to begin.</p>
                            </div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

// --- MAIN APP ---

export default function App() {
    const [token, setToken] = useState("");
    const [liveKitUrl, setLiveKitUrl] = useState("");
    const [connected, setConnected] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const connect = async () => {
        setError(null);
        try {
            const res = await fetch(`${SERVER_URL}/token?name=User`);
            if (!res.ok) {
                throw new Error(`Server error: ${res.status}`);
            }
            const data = await res.json();
            if (data.error) {
                setError(data.error);
                return;
            }
            setToken(data.token);
            setLiveKitUrl(data.url);
            setConnected(true);
        } catch (e: any) {
            setError(e.message || "Failed to connect to backend");
        }
    };

    const onDisconnected = () => {
        setConnected(false);
        setToken("");
        setLiveKitUrl("");
    };

    if (!connected) {
        return <ConnectScreen onConnect={connect} error={error} />;
    }

    return (
        <LiveKitRoom
            serverUrl={liveKitUrl}
            token={token}
            connect={true}
            video={false}
            audio={true}
            onDisconnected={onDisconnected}
            data-lk-theme="default"
        >
            <MyRoom />
        </LiveKitRoom>
    );
}

function MyRoom() {
    return (
        <>
            <RoomAudioRenderer />
            <StartAudio label="Click to allow audio" />
            <RealActiveCall />
        </>
    );
}

import { useRoomContext } from '@livekit/components-react';

function RealActiveCall() {
    const room = useRoomContext();
    const handleLeave = () => {
        room?.disconnect();
    };

    if (!room) return null;

    return <ActiveCall room={room} onLeave={handleLeave} />;
}
