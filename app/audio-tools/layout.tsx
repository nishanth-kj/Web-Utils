import type { Metadata } from "next";
import { ToolSeoLayout, toolMetadata, type ToolSeoSpec } from "@/lib/seo/tool-seo";

const SPEC: ToolSeoSpec = {
    path: "/audio-tools",
    title: "Audio Converter & Editor",
    description: "Convert audio to MP3 or WAV, change speed, pitch and volume, join tracks and add effects. Works in your browser.",
    keywords: [
        "audio to mp3",
        "audio to wav",
        "audio to opus",
        "wav to mp3",
        "m4a to mp3",
        "ogg to mp3",
        "flac to mp3",
        "mp3 to wav",
        "video to mp3",
        "extract audio from video",
    ],
    applicationCategory: "MultimediaApplication",
    featureList: [
        "Audio To MP3",
        "Audio To WAV",
        "Audio To OPUS",
        "WAV To MP3",
        "M4a To MP3",
        "OGG To MP3",
        "FLAC To MP3",
        "MP3 To WAV",
        "Video To MP3",
        "Extract Audio From Video",
        "Audio Joiner",
        "Audio Mixer",
        "Audio Volume",
        "Volume Booster",
        "Normalize Audio",
        "Audio Fade",
        "Audio Equalizer",
        "Audio Speed Changer",
        "Audio Tempo Changer",
        "Audio Pitch Shifter",
        "Reverse Audio",
        "Remove Silence",
        "Stereo Mono Converter",
        "Ringtone Maker",
        "Vocal Remover",
        "Voice Changer",
        "8d Audio Converter",
        "Slowed Reverb Maker",
        "Nightcore Maker",
        "Audio Tag Editor",
    ],
};

export const metadata: Metadata = toolMetadata(SPEC);

export default function Layout({ children }: { children: React.ReactNode }) {
    return <ToolSeoLayout spec={SPEC}>{children}</ToolSeoLayout>;
}
