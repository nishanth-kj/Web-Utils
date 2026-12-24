"use client";

import dynamic from "next/dynamic";
import type { SuitePanels } from "@/components/tool-kit/tool-suite";

const loading = () => <p className="text-sm text-muted-foreground">Loading…</p>;

/** Each tool loads only when it is opened. Keys match the tool ids in lib/constants/tool-suites.json. */
export const PANELS: SuitePanels = {
    "make-social-image": dynamic(() => import("./make-social-image").then((m) => m.SocialImageMakerPage), { loading }),
    "instagram-post-image": dynamic(() => import("./instagram-post-image").then((m) => m.InstagramPostImagePage), { loading }),
    "instagram-story-image": dynamic(() => import("./instagram-story-image").then((m) => m.InstagramStoryImagePage), { loading }),
    "instagram-carousel-splitter": dynamic(() => import("./instagram-carousel-splitter").then((m) => m.InstagramCarouselSplitterPage), { loading }),
    "facebook-cover-image": dynamic(() => import("./facebook-cover-image").then((m) => m.FacebookCoverImagePage), { loading }),
    "linkedin-post-image": dynamic(() => import("./linkedin-post-image").then((m) => m.LinkedinPostImagePage), { loading }),
    "linkedin-banner-image": dynamic(() => import("./linkedin-banner-image").then((m) => m.LinkedinBannerImagePage), { loading }),
    "x-post-image": dynamic(() => import("./x-post-image").then((m) => m.XPostImagePage), { loading }),
    "x-header-image": dynamic(() => import("./x-header-image").then((m) => m.XHeaderImagePage), { loading }),
    "youtube-thumbnail-image": dynamic(() => import("./youtube-thumbnail-image").then((m) => m.YoutubeThumbnailImagePage), { loading }),
    "youtube-banner-image": dynamic(() => import("./youtube-banner-image").then((m) => m.YoutubeBannerImagePage), { loading }),
    "pinterest-pin-image": dynamic(() => import("./pinterest-pin-image").then((m) => m.PinterestPinImagePage), { loading }),
    "open-graph-image-maker": dynamic(() => import("./open-graph-image-maker").then((m) => m.OpenGraphImageMakerPage), { loading }),
    "quote-card-maker": dynamic(() => import("./quote-card-maker").then((m) => m.QuoteCardMakerPage), { loading }),
    "profile-picture-maker": dynamic(() => import("./profile-picture-maker").then((m) => m.ProfilePictureMakerPage), { loading }),
    "social-image-resizer": dynamic(() => import("./social-image-resizer").then((m) => m.SocialImageResizerPage), { loading }),
    "social-image-size-guide": dynamic(() => import("./social-image-size-guide").then((m) => m.SocialImageSizeGuidePage), { loading }),
    "short-video-safe-zones": dynamic(() => import("./short-video-safe-zones").then((m) => m.ShortVideoSafeZonesPage), { loading }),
};
