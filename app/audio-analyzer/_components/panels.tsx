"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "audio-inspector": dynamic(() => import("./audio-inspector").then((m) => m.AudioInspectorPage), { loading }),
    "audio-spectrogram": dynamic(() => import("./audio-spectrogram").then((m) => m.AudioSpectrogramPage), { loading }),
    "audio-waveform-image": dynamic(() => import("./audio-waveform-image").then((m) => m.AudioWaveformImagePage), { loading }),
    "bpm-detector": dynamic(() => import("./bpm-detector").then((m) => m.BpmDetectorPage), { loading }),
    "tap-tempo": dynamic(() => import("./tap-tempo").then((m) => m.TapTempoPage), { loading }),
    "loudness-meter": dynamic(() => import("./loudness-meter").then((m) => m.LoudnessMeterPage), { loading }),
    "sound-level-meter": dynamic(() => import("./sound-level-meter").then((m) => m.SoundLevelMeterPage), { loading }),
    "metronome": dynamic(() => import("./metronome").then((m) => m.MetronomePage), { loading }),
    "guitar-tuner": dynamic(() => import("./guitar-tuner").then((m) => m.GuitarTunerPage), { loading }),
    "tone-generator": dynamic(() => import("./tone-generator").then((m) => m.ToneGeneratorPage), { loading }),
    "frequency-sweep": dynamic(() => import("./frequency-sweep").then((m) => m.FrequencySweepPage), { loading }),
    "noise-generator": dynamic(() => import("./noise-generator").then((m) => m.NoiseGeneratorPage), { loading }),
    "binaural-beats": dynamic(() => import("./binaural-beats").then((m) => m.BinauralBeatsPage), { loading }),
    "dtmf-tone-generator": dynamic(() => import("./dtmf-tone-generator").then((m) => m.DtmfToneGeneratorPage), { loading }),
    "speaker-test": dynamic(() => import("./speaker-test").then((m) => m.SpeakerTestPage), { loading }),
    "virtual-piano": dynamic(() => import("./virtual-piano").then((m) => m.VirtualPianoPage), { loading }),
    "drum-machine": dynamic(() => import("./drum-machine").then((m) => m.DrumMachinePage), { loading }),
    "text-to-speech": dynamic(() => import("./text-to-speech").then((m) => m.TextToSpeechPage), { loading }),
};
