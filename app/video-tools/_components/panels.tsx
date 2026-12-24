"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "video-converter": dynamic(() => import("./video-converter").then((m) => m.VideoConverterPage), { loading }),
    "mov-to-mp4": dynamic(() => import("./mov-to-mp4").then((m) => m.MovToMp4Page), { loading }),
    "mp4-to-webm": dynamic(() => import("./mp4-to-webm").then((m) => m.Mp4ToWebmPage), { loading }),
    "webm-to-mp4": dynamic(() => import("./webm-to-mp4").then((m) => m.WebmToMp4Page), { loading }),
    "trim-video": dynamic(() => import("./trim-video").then((m) => m.TrimVideoPage), { loading }),
    "crop-video": dynamic(() => import("./crop-video").then((m) => m.CropVideoPage), { loading }),
    "resize-video": dynamic(() => import("./resize-video").then((m) => m.ResizeVideoPage), { loading }),
    "rotate-flip-video": dynamic(() => import("./rotate-flip-video").then((m) => m.RotateFlipVideoPage), { loading }),
    "video-speed-changer": dynamic(() => import("./video-speed-changer").then((m) => m.VideoSpeedChangerPage), { loading }),
    "video-merger": dynamic(() => import("./video-merger").then((m) => m.VideoMergerPage), { loading }),
    "video-looper": dynamic(() => import("./video-looper").then((m) => m.VideoLooperPage), { loading }),
    "mute-video": dynamic(() => import("./mute-video").then((m) => m.MuteVideoPage), { loading }),
    "video-volume-booster": dynamic(() => import("./video-volume-booster").then((m) => m.VideoVolumeBoosterPage), { loading }),
    "add-text-to-video": dynamic(() => import("./add-text-to-video").then((m) => m.AddTextToVideoPage), { loading }),
    "images-to-video": dynamic(() => import("./images-to-video").then((m) => m.ImagesToVideoPage), { loading }),
    "audiogram-video-maker": dynamic(() => import("./audiogram-video-maker").then((m) => m.AudiogramVideoMakerPage), { loading }),
    "video-frame-extractor": dynamic(() => import("./video-frame-extractor").then((m) => m.VideoFrameExtractorPage), { loading }),
    "video-thumbnail-grid": dynamic(() => import("./video-thumbnail-grid").then((m) => m.VideoThumbnailGridPage), { loading }),
    "video-metadata": dynamic(() => import("./video-metadata").then((m) => m.VideoMetadataPage), { loading }),
    "webcam-recorder": dynamic(() => import("./webcam-recorder").then((m) => m.WebcamRecorderPage), { loading }),
    "webcam-photo": dynamic(() => import("./webcam-photo").then((m) => m.WebcamPhotoPage), { loading }),
};
