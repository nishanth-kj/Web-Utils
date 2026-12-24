"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "audio-to-mp3": dynamic(() => import("./audio-to-mp3").then((m) => m.AudioToMp3Page), { loading }),
    "audio-to-wav": dynamic(() => import("./audio-to-wav").then((m) => m.AudioToWavPage), { loading }),
    "audio-to-opus": dynamic(() => import("./audio-to-opus").then((m) => m.AudioToOpusPage), { loading }),
    "wav-to-mp3": dynamic(() => import("./wav-to-mp3").then((m) => m.WavToMp3Page), { loading }),
    "m4a-to-mp3": dynamic(() => import("./m4a-to-mp3").then((m) => m.M4aToMp3Page), { loading }),
    "ogg-to-mp3": dynamic(() => import("./ogg-to-mp3").then((m) => m.OggToMp3Page), { loading }),
    "flac-to-mp3": dynamic(() => import("./flac-to-mp3").then((m) => m.FlacToMp3Page), { loading }),
    "mp3-to-wav": dynamic(() => import("./mp3-to-wav").then((m) => m.Mp3ToWavPage), { loading }),
    "video-to-mp3": dynamic(() => import("./video-to-mp3").then((m) => m.VideoToMp3Page), { loading }),
    "extract-audio-from-video": dynamic(() => import("./extract-audio-from-video").then((m) => m.ExtractAudioFromVideoPage), { loading }),
    "audio-joiner": dynamic(() => import("./audio-joiner").then((m) => m.AudioJoinerPage), { loading }),
    "audio-mixer": dynamic(() => import("./audio-mixer").then((m) => m.AudioMixerPage), { loading }),
    "audio-volume": dynamic(() => import("./audio-volume").then((m) => m.AudioVolumePage), { loading }),
    "volume-booster": dynamic(() => import("./volume-booster").then((m) => m.VolumeBoosterPage), { loading }),
    "normalize-audio": dynamic(() => import("./normalize-audio").then((m) => m.NormalizeAudioPage), { loading }),
    "audio-fade": dynamic(() => import("./audio-fade").then((m) => m.AudioFadePage), { loading }),
    "audio-equalizer": dynamic(() => import("./audio-equalizer").then((m) => m.AudioEqualizerPage), { loading }),
    "audio-speed-changer": dynamic(() => import("./audio-speed-changer").then((m) => m.AudioSpeedChangerPage), { loading }),
    "audio-tempo-changer": dynamic(() => import("./audio-tempo-changer").then((m) => m.AudioTempoChangerPage), { loading }),
    "audio-pitch-shifter": dynamic(() => import("./audio-pitch-shifter").then((m) => m.AudioPitchShifterPage), { loading }),
    "reverse-audio": dynamic(() => import("./reverse-audio").then((m) => m.ReverseAudioPage), { loading }),
    "remove-silence": dynamic(() => import("./remove-silence").then((m) => m.RemoveSilencePage), { loading }),
    "stereo-mono-converter": dynamic(() => import("./stereo-mono-converter").then((m) => m.StereoMonoConverterPage), { loading }),
    "ringtone-maker": dynamic(() => import("./ringtone-maker").then((m) => m.RingtoneMakerPage), { loading }),
    "vocal-remover": dynamic(() => import("./vocal-remover").then((m) => m.VocalRemoverPage), { loading }),
    "voice-changer": dynamic(() => import("./voice-changer").then((m) => m.VoiceChangerPage), { loading }),
    "8d-audio-converter": dynamic(() => import("./8d-audio-converter").then((m) => m.Tool8dAudioConverterPage), { loading }),
    "slowed-reverb-maker": dynamic(() => import("./slowed-reverb-maker").then((m) => m.SlowedReverbMakerPage), { loading }),
    "nightcore-maker": dynamic(() => import("./nightcore-maker").then((m) => m.NightcoreMakerPage), { loading }),
    "audio-tag-editor": dynamic(() => import("./audio-tag-editor").then((m) => m.AudioTagEditorPage), { loading }),
};
