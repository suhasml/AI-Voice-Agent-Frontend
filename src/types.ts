export interface ToolPacket {
    type: "tool_call";
    tool: string;
    status: "started" | "completed" | "failed";
    details: string;
    timestamp: string;
}

export interface SummaryPacket {
    type: "summary";
    summary: string;
    appointments: any[];
}

export interface CostPacket {
    type: "cost";
    total: number;
    breakup: {
        llm: number;
        stt: number;
        tts: number;
        transport: number;
    };
    duration: number; // in seconds
    timestamp: string;
}

export type AgentPacket = ToolPacket | SummaryPacket | CostPacket;
