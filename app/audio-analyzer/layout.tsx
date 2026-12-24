import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/audio-analyzer",
    title: "Audio Analyzer & Sound Generator",
    description: "Measure loudness, tempo and frequencies, generate test tones, and use a tuner, metronome or piano. Works in your browser.",
    keywords: [
        "audio inspector",
        "audio spectrogram",
        "audio waveform image",
        "bpm detector",
        "tap tempo",
        "loudness meter",
        "sound level meter",
        "metronome",
        "guitar tuner",
        "tone generator",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Audio Inspector",
        "Audio Spectrogram",
        "Audio Waveform Image",
        "Bpm Detector",
        "Tap Tempo",
        "Loudness Meter",
        "Sound Level Meter",
        "Metronome",
        "Guitar Tuner",
        "Tone Generator",
        "Frequency Sweep",
        "Noise Generator",
        "Binaural Beats",
        "Dtmf Tone Generator",
        "Speaker Test",
        "Virtual Piano",
        "Drum Machine",
        "Text To Speech",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
