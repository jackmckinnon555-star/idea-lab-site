# Picture sources and delivery for a picture-heavy static page (YouTube thumbnails, Roblox, Steam, Fortnite)

Research date: 2026-12-02 (US local time; server clocks read 2026-12-03, about 04:00 to 04:20 UTC).

How to read the sources in this file:

- "Official" means a platform's own documentation or terms page.
- "Community" means forum posts, blog posts or open-source project notes. These describe undocumented behaviour.
- "Direct probe" means a plain unauthenticated HTTP request made for this research on the date above, with no Referer header unless stated. The link is the exact URL requested. Image bytes were read in memory to get pixel sizes; nothing was saved. Probes describe what the hosts did on that date for the sampled ids and nothing more.
- Nothing here is legal advice. The terms sections report what the documents and published commentary say.

YouTube sample used for the probes: 17 uploads from 2026-08 to 2026-12 (7 ordinary videos, 10 Shorts) taken from the public upload feeds of three very large channels, plus 5 older well-known videos (2005, 2009, 2012, 2013, 2017). Large channels upload in HD and use custom thumbnails, so the sample says little about small channels or low-resolution uploads.

## 1. YouTube thumbnails: which still-image URLs exist, at what sizes, and how to fall back

### Takeaway

For every 2026 upload sampled (ordinary and Shorts), all six standard JPEG files existed, including the 1280x720 `maxresdefault`/`hq720`, and so did the WebP `maxresdefault`; only the 16:9 files (`mqdefault`, `maxresdefault`, `hq720`) are free of baked-in black bars. A missing file returns HTTP 404 with a real 120x90 grey JPEG body, so `onerror` does not fire: detect it with a `naturalWidth === 120` check on `load`, with a cross-origin HEAD request (the host sends `Access-Control-Allow-Origin: *`), or, simplest for a static site, by probing at build time. A `no-referrer` policy made no difference.

### Cited Findings

**Officially documented**

- The YouTube Data API documents five thumbnail keys for videos: `default` 120x90, `medium` 320x180, `high` 480x360, `standard` 640x480 and `maxres` 1280x720. `standard` is described as "available for some videos"; `maxres` is described as "A high resolution (720p) version of the thumbnail image." — [YouTube Data API, Thumbnails](https://developers.google.com/youtube/v3/docs/thumbnails)
- The same page says (as retrieved 2026-12-02): "For standard videos, the image isn't cropped and might include black bars to fill the frame", "For YouTube Shorts, custom thumbnail images are center-cropped to a 9:16 portrait aspect ratio" (up to 2160x3840), and "If an uploaded thumbnail image doesn't match the required dimensions, YouTube resizes it without changing its aspect ratio." — [YouTube Data API, Thumbnails](https://developers.google.com/youtube/v3/docs/thumbnails)
- The API documents key names and sizes only. Building `i.ytimg.com/vi/<id>/<name>.jpg` URLs by hand, and every file name beyond the five keys, is not documented there. — [YouTube Data API, Thumbnails](https://developers.google.com/youtube/v3/docs/thumbnails)
- The official way to learn which sizes exist for a video is `videos.list` with `part=snippet`, reading `snippet.thumbnails`. — [Sentry answer summarising the API route](https://sentry.io/answers/how-do-i-get-a-youtube-video-thumbnail-from-the-youtube-api); [YouTube Data API, Thumbnails](https://developers.google.com/youtube/v3/docs/thumbnails)

**Variant table (direct probe, 2026-12-02; undocumented unless marked)**

JPEG lives at `https://i.ytimg.com/vi/<id>/<name>.jpg`; WebP at `https://i.ytimg.com/vi_webp/<id>/<name>.webp`.

| File name | Pixels | Shape | Black bars baked in (ordinary 16:9 video) | Existed in sample |
|---|---|---|---|---|
| `default` (official key `default`) | 120x90 | 4:3 | Yes, top and bottom | 22 of 22 |
| `mqdefault` (official `medium`) | 320x180 | 16:9 | No | 22 of 22 |
| `hqdefault` (official `high`) | 480x360 | 4:3 | Yes, top and bottom | 22 of 22 |
| `sddefault` (official `standard`) | 640x480 | 4:3 | Yes, top and bottom | 21 of 22 (404 for the 2005 240p video) |
| `maxresdefault` (official `maxres`) | 1280x720 | 16:9 | No | 21 of 22 (404 for the 2005 240p video) |
| `hq720` | 1280x720 | 16:9 | No | 21 of 22; same byte length as `maxresdefault` in 6 of 6 videos compared |
| `0` | 480x360 | 4:3 | Yes | 6 of 6 probed; same byte length as `hqdefault` |
| `1`, `2`, `3` (auto-picked frames) | 120x90 | 4:3 | Yes (`1` measured) | 6 of 6 probed |
| `mq1`..`mq3` | 320x180 | 16:9 | Not measured | 6 of 6 probed |
| `hq1`..`hq3` | 480x360 | 4:3 | Not measured | 6 of 6 probed |
| `sd1`..`sd3` | 640x480 | 4:3 | Not measured | 5 of 6 probed (404 for the 2005 video) |
| `maxres1`..`maxres3`, `hq720_1`..`hq720_3` | 1280x720 | 16:9 | Not measured | 5 of 6 probed (404 for the 2005 video); `hq720_N` same byte length as `maxresN` |
| `oardefault`, `oar1`..`oar3` ("original aspect ratio") | Shorts: 1080x1920 (also 720x1280 and 1215x2160 seen for `oardefault`) | 9:16 for Shorts | No | See Shorts rows below |
| `frame0` | 480x268, 268x480 or 320x240 | Source shape | No | 6 of 6 probed |
| WebP `default`, `mqdefault`, `hqdefault`, `sddefault`, `maxresdefault`, `hq720`, `1`..`3`, `oar2` | Same pixels as JPEG | Same | Same | Same pattern as JPEG on the 6 videos probed in full; WebP `maxresdefault` on 21 of 22 |

The "6 probed" rows cover the six videos whose full file list was requested (2005, 2009, two ordinary 2026 uploads, two 2026 Shorts); the other rows cover all 22 videos.

Sources for the table: example probes [ordinary 2026 video, hqdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/hqdefault.jpg), [maxresdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg), [hq720](https://i.ytimg.com/vi/6C-xmYnZ_Rc/hq720.jpg), [WebP maxresdefault](https://i.ytimg.com/vi_webp/6C-xmYnZ_Rc/maxresdefault.webp), [2005 video, sddefault (404)](https://i.ytimg.com/vi/jNQXAC9IVRw/sddefault.jpg), [2009 video, oar2](https://i.ytimg.com/vi/dQw4w9WgXcQ/oar2.jpg), [Short, oardefault](https://i.ytimg.com/vi/K1hX54cdhA8/oardefault.jpg).

- Black bars were measured, not eyeballed: on four ordinary 16:9 videos the top and bottom tenth of `default`, `hqdefault` and `sddefault` (and of `1` on three of them) had mean brightness 0.0 to 1.8 on a 0 to 255 scale, while `mqdefault`, `maxresdefault` and `hq720` had ordinary picture content there (for example 217 and 213). — direct probe, e.g. [hqdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/hqdefault.jpg) versus [maxresdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg)
- The 2005 video has a 4:3 source: its 4:3 files had no bars, and the outer 15% of its 16:9 `mqdefault` was dark (mean 18 and 25), consistent with side bars. So bars appear whenever the source shape and the file shape differ. — direct probe, [4:3 source, mqdefault](https://i.ytimg.com/vi/jNQXAC9IVRw/mqdefault.jpg)
- Community notes agree on shapes: `maxresdefault` and `mqdefault` are about 16:9, the others 4:3, and centring a 4:3 image in a 16:9 box hides the bars. — [lite-youtube-embed thumbnail notes](https://cdn.jsdelivr.net/gh/paulirish/lite-youtube-embed@0.3.4/youtube-thumbnail-urls.md)
- Guessed larger files (`hq1080`, `hq1440`, `hq2160`, `maxres2k`, `maxres4k`, `uhddefault`, `fhddefault`, `maxresdefault_2x`, `hq720_2x`) all returned the 404 placeholder. No still larger than 1280x720 was found on the unsigned path for ordinary videos. — direct probe, e.g. [hq1080](https://i.ytimg.com/vi/6C-xmYnZ_Rc/hq1080.jpg)
- The hosts `i1`, `i3`, `i4`, `i9.ytimg.com` and `img.youtube.com` served the same image as `i.ytimg.com`. — direct probe, e.g. [img.youtube.com](https://img.youtube.com/vi/6C-xmYnZ_Rc/mqdefault.jpg)

**Reliability for 2025 to 2026 uploads and for Shorts**

- All 7 ordinary videos uploaded 2026-09 to 2026-11 returned 200 for `default`, `mqdefault`, `hqdefault`, `sddefault`, `maxresdefault`, `hq720` and WebP `maxresdefault`; all 7 returned 404 for `oardefault` and `oar2`. — direct probe, e.g. [cmGMlzXlbUQ maxresdefault](https://i.ytimg.com/vi/cmGMlzXlbUQ/maxresdefault.jpg), [oar2 (404)](https://i.ytimg.com/vi/cmGMlzXlbUQ/oar2.jpg)
- All 10 Shorts uploaded 2026-08 to 2026-12 returned 200 for the same six standard files at the same pixel sizes (so a 1280x720 16:9 file exists for Shorts). `oar2` existed for all 10 at 1080x1920. `oardefault` existed for 8 of 10 (five at 1080x1920, one at 720x1280, two at 1215x2160) and was 404 for 2. — direct probe, e.g. [Short maxresdefault](https://i.ytimg.com/vi/nSfjkpB3Mvc/maxresdefault.jpg), [oar2](https://i.ytimg.com/vi/AzNj9WTq_aY/oar2.jpg), [oardefault (404)](https://i.ytimg.com/vi/AzNj9WTq_aY/oardefault.jpg)
- For Shorts, the 16:9 and 4:3 files are not letterboxed with black. The vertical picture sits in the centre and the sides are a low-detail (blurred) fill: edge detail measured 1.0 to 4.4 in the side areas against 10.4 to 20.9 in the centre strip, where an ordinary 16:9 thumbnail measured 26.6 at the sides. This is a pixel-statistics result; the images were not looked at by eye. — direct probe, e.g. [K1hX54cdhA8 maxresdefault](https://i.ytimg.com/vi/K1hX54cdhA8/maxresdefault.jpg)
- The 9:16 `oardefault` is not always the same picture as the 16:9 default. In 1 of 5 Shorts the centre strip of `maxresdefault` matched `oardefault` (mean difference 2.0 on a 0 to 255 scale); in the other 4 it did not (52 to 88), and in those `oardefault` had the same byte length as `oar2`, an auto-picked frame. — direct probe, [match](https://i.ytimg.com/vi/aJv3QJrFp_Q/oardefault.jpg), [no match](https://i.ytimg.com/vi/K1hX54cdhA8/oardefault.jpg)
- `oar*` also exists for some older ordinary videos (1920x1080 for a 2009 upload, 1280x720 for 2012 and 2017 uploads, 320x240 for a 2005 upload) and was missing for a 2013 upload and for all 2026 ordinary uploads. — direct probe, e.g. [2012 video oar2](https://i.ytimg.com/vi/9bZkp7q19f0/oar2.jpg), [2013 video oar2 (404)](https://i.ytimg.com/vi/M7lc1UVf-VE/oar2.jpg)
- The only community mention of the Shorts `oar2` path found was one developer blog post; no official page mentions it. — [DEV Community post on thumbnail CDN structure](https://dev.to/shaheryaramin/how-youtube-stores-thumbnail-images-cdn-structure-resolutions-and-the-maxres-fallback-2amp)
- Community sources agree `sddefault` and `maxresdefault` are missing for some videos but disagree on why: one says `maxresdefault` needs a source upload of 720p or more, another says it needs a custom thumbnail upload. One blog claims about 40% of videos 404 at `maxresdefault`; no evidence was given. Treat all three as unverified. — [SitePoint](https://www.sitepoint.com/youtube-video-thumbnail-urls/); [DEV Community](https://dev.to/shaheryaramin/how-youtube-stores-thumbnail-images-cdn-structure-resolutions-and-the-maxres-fallback-2amp); [wildandfreetools blog](https://wildandfreetools.com/blog/youtube-maxresdefault-404-not-available/)
- An open-source test of 304 videos found the best available image was most often `maxresdefault.webp`, and that whenever a larger WebP existed the smaller WebP sizes existed too. That project defaults to `sddefault.webp` with a fallback to `hqdefault.jpg`. No test date is given on the page. — [lite-youtube-embed thumbnail notes](https://cdn.jsdelivr.net/gh/paulirish/lite-youtube-embed@0.3.4/youtube-thumbnail-urls.md)

**What a missing file returns, and how to detect it**

- A missing JPEG returns status 404, `Content-Type: image/jpeg`, a 1,097-byte JPEG that is 120x90 pixels, and `Cache-Control: public, max-age=30`. A missing WebP returns 404 with a 552-byte 120x90 WebP. A HEAD request returns 404 with `Content-Length: 1097`. An id that does not exist returns the same thing. — direct probe, [missing maxresdefault](https://i.ytimg.com/vi/jNQXAC9IVRw/maxresdefault.jpg), [missing WebP](https://i.ytimg.com/vi_webp/jNQXAC9IVRw/maxresdefault.webp), [made-up id](https://i.ytimg.com/vi/AAAAAAAAAAA/hqdefault.jpg)
- Because the 404 carries a decodable image, `<img>` shows the grey picture and fires `load`, not `error`. — [lite-youtube-embed thumbnail notes](https://cdn.jsdelivr.net/gh/paulirish/lite-youtube-embed@0.3.4/youtube-thumbnail-urls.md); the general browser behaviour is long-standing: [Mozilla bug 299138](https://bugzilla.mozilla.org/show_bug.cgi?id=299138), [WebKit bug 266676](https://bugs.webkit.org/show_bug.cgi?id=266676), [Sentry blog on 404 image fallbacks](https://blog.sentry.io/fallbacks-for-http-404-images-in-html-and-javascript)
- The established client-side test is an `onload` handler that checks `naturalWidth` (and `naturalHeight`) against 120 and 90 and then swaps to a smaller file. AMP's YouTube component and lite-youtube-embed use it. — [lite-youtube-embed thumbnail notes](https://cdn.jsdelivr.net/gh/paulirish/lite-youtube-embed@0.3.4/youtube-thumbnail-urls.md); [Nuxt Scripts pull request 235 (mirror)](https://github2.scsujunhua.workers.dev/nuxt/scripts/pull/235)
- Known limit of that test: it cannot be used on `default` itself, which is genuinely 120x90. — [Nuxt Scripts pull request 235 (mirror)](https://github2.scsujunhua.workers.dev/nuxt/scripts/pull/235)
- Successful responses carry `Access-Control-Allow-Origin: *`, `Cross-Origin-Resource-Policy: cross-origin` and `Timing-Allow-Origin: *`, and an OPTIONS preflight from another origin returned 200 with the same headers. — direct probe, [hqdefault with an Origin header](https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg)

**Referrer policy, caching and versioning**

- The same thumbnail returned 200 with identical headers and bytes when sent with no Referer, with `Referer: https://example.com/`, and with `Origin: https://example.com`. — direct probe, [hqdefault](https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg)
- Successful responses carry `Cache-Control: public, max-age=7200` (two hours) and a numeric `ETag`; all files for one video shared the same ETag value (for example `"1795899183"` on both `hqdefault` and `maxresdefault` of one video). The host advertises HTTP/3 through `Alt-Svc`. A query string (`?v=123`) is accepted and ignored. — direct probe, [maxresdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg), [hqdefault?v=123](https://i.ytimg.com/vi/6C-xmYnZ_Rc/hqdefault.jpg?v=123)

**Measured file sizes (direct probe, three ordinary 2026 videos and two Shorts)**

| File | JPEG bytes | WebP bytes |
|---|---|---|
| `mqdefault` 320x180 | 12,257 to 17,540 | 18,552 to 20,576 |
| `hqdefault` 480x360 | 17,962 to 26,493 | 35,604 to 36,312 |
| `sddefault` 640x480 | 67,619 to 101,125 | 55,356 to 58,306 |
| `maxresdefault` 1280x720 | 194,165 to 339,698 | 165,440 to 198,138 |
| Shorts `maxresdefault` 1280x720 | 141,331 to 152,489 | 47,960 to 52,264 |
| Shorts `oardefault` 1080x1920 | 167,885 to 244,394 | 100,498 to 177,014 |

Sources: [6C-xmYnZ_Rc JPEG](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg), [WebP](https://i.ytimg.com/vi_webp/6C-xmYnZ_Rc/maxresdefault.webp), [q6fgVVmdpgY mqdefault JPEG](https://i.ytimg.com/vi/q6fgVVmdpgY/mqdefault.jpg), [WebP](https://i.ytimg.com/vi_webp/q6fgVVmdpgY/mqdefault.webp), [Short](https://i.ytimg.com/vi_webp/MxRpi8BEN4Q/maxresdefault.webp). At 640 and 1280 wide WebP was smaller than JPEG for every video compared (six videos). At 320 and 480 wide it was mixed: on the two ordinary 2026 videos WebP was larger than JPEG at both sizes; on the two Shorts WebP was slightly smaller at 320 and larger at 480; on a 2009 video WebP was smaller at every size; on the 2005 video WebP was larger at both. — direct probe, e.g. [2009 video WebP hqdefault](https://i.ytimg.com/vi_webp/dQw4w9WgXcQ/hqdefault.webp), [Short WebP mqdefault](https://i.ytimg.com/vi_webp/K1hX54cdhA8/mqdefault.webp)

**A/B tested thumbnails ("Test and compare")**

- YouTube's help page says creators can test up to 3 titles and thumbnails, that "all variations are shown to viewers at the same time", and that a test "can take a few days or up to 2 weeks". The version with the highest watch time is then shown to everyone; with no clear winner the first uploaded one is used. "The control group will only see the default thumbnail and title." — [YouTube Help, Test and compare](https://support.google.com/youtube/answer/13861714)
- Tests are not available for Shorts, scheduled lives, premieres, made-for-kids, mature-audience or private videos. If any tested thumbnail is below 720p, all test thumbnails are downscaled to 480p. — [YouTube Help, Test and compare](https://support.google.com/youtube/answer/13861714)
- Title testing was added to the feature later; the current official page is titled "A/B test titles & thumbnails". — [YouTube Help, A/B test titles and thumbnails](https://support.google.com/youtube/answer/16391400)

### Inferences

- For a 16:9 tile grid the bar-free ladder on the unsigned path is short: `mqdefault` (320 wide) and `maxresdefault`/`hq720` (1280 wide). There is no bar-free file between them. `hqdefault` and `sddefault` can fill the gap only if the tile crops them (`object-fit: cover` in a 16:9 box removes exactly the bars: 480x360 shows as 480x270, 640x480 as 640x360).
- A safe `srcset` is therefore `mqdefault.jpg 320w, sddefault.jpg 640w, maxresdefault.jpg 1280w` on an `<img>` with `object-fit: cover` and a fixed 16:9 box, but only for ids where the larger files are known to exist. If the browser picks a candidate that is missing it will show the grey 120x90 placeholder, and the `naturalWidth` check then has to rewrite `srcset`, not only `src`.
- Since the site is built by a Node script, the most dependable fallback is to resolve it at build time: send a HEAD request per id for `maxresdefault`, then `sddefault`, and write only the files that returned 200 into the page. A small `onload` `naturalWidth === 120` guard can stay as a safety net for files that disappear later.
- Because the host sends `Access-Control-Allow-Origin: *`, a browser could also check a file with `fetch(url, { method: "HEAD" })` and read the 404 status directly, and could draw a thumbnail to a canvas to read a dominant colour. This follows from the measured headers; it was not tested in a browser.
- WebP from `vi_webp` is worth using at 640 and 1280 wide, where it saved roughly 40% to 70% in the samples; at 320 and 480 wide it was often no smaller than JPEG, so plain JPEG is fine there.
- For Shorts on a 16:9 grid, the 16:9 files work without special handling (blurred sides). For a full-screen detail view of a Short, `oar2` was the more reliable 9:16 file than `oardefault` (10 of 10 against 8 of 10), but it is an auto-picked frame and may not be the creator's chosen picture.
- The ETag looks like a Unix time of the thumbnail's last change: `1795899183` is 2026-11-28 20:53 UTC for a video published 2026-11-28 17:00 UTC, and `1749462010` is 2025-06-09 for a 2009 video. If so, a changed ETag at build time is a cheap signal that a thumbnail was swapped. This reading is a guess from two values.
- During an A/B test a hot-linked URL can only show one image to everyone. Nothing found says which one; the help page's "default" wording for the control group suggests the first uploaded thumbnail, but that is not confirmed for the static URL. With a two-hour cache lifetime, a hot-linked tile would follow the winner within hours of the test ending.

### Gaps

- Which image `i.ytimg.com/vi/<id>/...` serves while a Test and compare run is live is not documented and could not be tested (no way to identify a video under test from outside).
- No evidence was gathered for small channels, low-resolution uploads, or videos with no custom thumbnail from 2025 to 2026. The claim that `maxresdefault` depends on source resolution or on a custom thumbnail remains unconfirmed.
- Whether thumbnails of deleted or private videos keep resolving, and for how long, was not tested (no known removed id was probed). A made-up id returns the 404 placeholder.
- YouTube's own pages use extra signed query parameters on thumbnail URLs for other crops and sizes. They were not investigated; no source was found describing a way for third parties to produce them.
- The lite-youtube-embed test of 304 videos has no date on the page, so its age is unknown.
- Browser behaviour for the cross-origin HEAD check and for `srcset` fallback was reasoned from headers and specifications, not tested in Chrome, Safari and Firefox.

## 2. YouTube terms, developer policies, brand rules and legal commentary on showing other people's thumbnails and titles

### Takeaway

YouTube's API documents say thumbnails and titles shown by an API client must be unaltered, clearly attributed to YouTube, kept fresh (stored data deleted or refreshed after 30 days) and not scraped; a page that uses no API falls back on the general Terms of Service, which bar using Content except as the Service allows or with permission, and which name the embeddable player as the allowed way to show videos. US commentary treats small search-style thumbnails as fair use in the leading Ninth Circuit cases and treats in-line linking to an image hosted elsewhere as not "displaying a copy" in the Ninth Circuit, but New York federal trial courts have rejected that second rule, so lawyers advise caution.

### Cited Findings

**YouTube Terms of Service (apply to every user of the service)**

- The terms are dated and effective December 15, 2023. — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)
- "Content" is defined to include "videos, audio (for example music and other sounds), graphics, photos, text (such as comments and scripts), branding (including trade names, trademarks, service marks, or logos)". Thumbnails are not named but graphics and photos are. — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)
- Under Permissions and Restrictions, users may not "access, reproduce, download, distribute, transmit, broadcast, display, sell, license, alter, modify or otherwise use any part of the Service or any Content except: (a) as expressly authorized by the Service; or (b) with prior written permission from YouTube and, if applicable, the respective rights holders". — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)
- Users may not "access the Service using any automated means (such as robots, botnets or scrapers) except (a) in the case of public search engines, in accordance with YouTube's robots.txt file; or" a second listed exception that the retrieved excerpt did not capture. — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)
- "You may also show YouTube videos through the embeddable YouTube player." — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)

**YouTube API Services Terms of Service (apply to those who use the APIs)**

- Acceptance is by use: "By accessing and using the YouTube API Services ... you agree to be bound by the Agreement." An "API Client" is "a website or software application (including a mobile application) developed by you" that uses the services. — [YouTube API Services Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service)
- "API Data" covers "data, content (including audiovisual content) and information provided to API Clients". — [YouTube API Services Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service)
- Section 16.3: "no rights or licenses are granted to reproduce or distribute audiovisual content". Section 10.3: "All API Clients must provide proper attribution in accordance with the YouTube Branding Guidelines". — [YouTube API Services Terms of Service](https://developers.google.com/youtube/terms/api-services-terms-of-service)

**YouTube API Services Developer Policies**

- III.F.2.a: "Any API Client page or feature that displays YouTube content" ... "must make clear to the viewer that YouTube is the source of the relevant content"; "The API Client cannot provide one general set of attribution for all search results from various sources." III.F.2.c: clients "must display applicable YouTube Brand Features and any other YouTube-provided attribution on all types of devices." — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- III.F.2.b: "Content that does not originate from YouTube must not be shown in a way that suggests that the content" comes from YouTube. — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- Storage: III.E.4.c "After 30 calendar days, the API Client must either delete or refresh the stored data." III.E.4.d allows clients to "temporarily store limited amounts of Non-Authorized Data for as long as is necessary". Clients "must display the most updated API Data available in their user-facing presentations". — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- Scraping: III.E.6 clients "must not, and must not encourage, enable, or require others to, directly or indirectly, scrape" YouTube; III.I.14 bars using "any technology other than YouTube API Services to access or retrieve API Data". — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- Advertising: III.G.1.d restricts selling "advertising, sponsorships, or promotions on any page or screen that contains YouTube API Data" (the clause has conditions; read it in full). — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- Aggregation and insight: III.E.2 limits aggregating API Data and using it "to gain insights"; a section applying "starting June 01, 2026" adds rules on derived metrics. — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)
- Search mixing: III.C.5 clients "must not merge or intermix results from sources other than YouTube and present them as YouTube search results." — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)

**YouTube's plain-language policy guide and minimum functionality rules**

- "In general, video metadata such as thumbnail and title must be visible to the viewer and unmodified." "The video thumbnail must not be altered." — [Complying with YouTube's Developer Policies](https://developers.google.com/youtube/terms/developer-policies-guide)
- "Custom play buttons over the YouTube thumbnail are acceptable, but tapping must initiate playback." — [Complying with YouTube's Developer Policies](https://developers.google.com/youtube/terms/developer-policies-guide)
- When YouTube data sits beside data from other platforms "you must make the difference clear to the user"; an accepted example is a client that "lists YouTube videos alongside videos available on other platforms while clearly distinguishing them". — [Complying with YouTube's Developer Policies](https://developers.google.com/youtube/terms/developer-policies-guide)
- "Any YouTube thumbnail that initiates a playback must be at least 120 pixels wide and 70 pixels tall." — [Required Minimum Functionality](https://developers.google.com/youtube/terms/required-minimum-functionality)

**YouTube API branding guidelines**

- The branding page covers logos and icons only; it has no rule written for thumbnails or titles. "Any YouTube logo used within an application must link back to YouTube content or to a YouTube component of that application." — [YouTube API Services Branding Guidelines](https://developers.google.com/youtube/branding_guidelines)
- The YouTube Icon is the suggested marker where "Content from different sources is intermingled such that you need to display attribution next to multiple individual content elements to clearly identify their sources." — [YouTube API Services Branding Guidelines](https://developers.google.com/youtube/branding_guidelines)
- "You must never use the YouTube name or any abbreviation, acronym, or variant of the word YouTube" in the overall name of an application; do not change logo colours; "Do not display the logo as the most prominent element on your web page." — [YouTube API Services Branding Guidelines](https://developers.google.com/youtube/branding_guidelines)

**US legal commentary on thumbnails and in-line linking (reported, not advice)**

- Kelly v. Arriba Soft, 336 F.3d 811 (9th Cir. 2003): "The creation and use of the thumbnails in the search engine was a fair use." The court did not decide the question of displaying the full-size image. — [Stanford Copyright and Fair Use Center summary](https://fairuse.stanford.edu/case/kelly-v-arriba-soft-corp); [US Copyright Office summary](https://www.copyright.gov/fair-use/summaries/kelly-arriba-9thcir2003.pdf)
- Perfect 10 v. Amazon.com, 508 F.3d 1146 (9th Cir. 2007): the court treated a search engine's thumbnails as "highly transformative" and fair, and set out the "server test", under which a site that links in-line to an image stored on someone else's server does not itself display a copy. — [US Copyright Office summary](https://www.copyright.gov/fair-use/summaries/perfect10-amazon-9thcir2007.pdf); [Wikipedia case article](https://en.wikipedia.org/wiki/Perfect_10,_Inc._v._Amazon.com,_Inc.)
- Hunley v. Instagram (9th Cir., July 17, 2023) reaffirmed the server test, held it is not limited to search engines, and held that embedding "does not 'display a copy'" of the image. — [Stanford summary](https://fairuse.stanford.edu/case/alexis-hunley-et-al-v-instagram-llc); [opinion on Justia](https://law.justia.com/cases/federal/appellate-courts/ca9/22-15293/22-15293-2023-07-17.html)
- Federal trial courts in New York have rejected the server test: Goldman v. Breitbart (2018), Nicklen v. Sinclair (2021) and McGucken v. Newsweek (2022). — [Davis Wright Tremaine, August 3, 2023](https://www.dwt.com/insights/2023/08/server-test-instagram-case-ninth-circuit); [Proskauer on Goldman](https://newmedialaw.proskauer.com/2018/03/02/new-york-court-rebuffs-ninth-circuits-copyright-server-test-finds-embedded-tweet-displaying-copyrighted-image-to-be-infringement/); [Weil on Nicklen](https://www.weil.com/-/media/mailings/2021/q2/ip-media-alert-august-9-2021embedding-the-server-test-rift-sdny-decision-bucks-ninth-circuit-once-ag.pdf)
- A law-firm note on Hunley advises that the decision binds only the Ninth Circuit, that publishers should "proceed with caution" when embedding others' content, consider a licence, and weigh defences such as fair use beforehand. — [Davis Wright Tremaine, August 3, 2023](https://www.dwt.com/insights/2023/08/server-test-instagram-case-ninth-circuit)
- Academic criticism exists: a 2023 Wisconsin Law Review note argues the server test should be abandoned and that Perfect 10 could have been decided on fair use alone. — [Wisconsin Law Review note](https://wlr.law.wisc.edu/wp-content/uploads/sites/1263/2023/12/4.-James-M.-Twieg-Note-Imperfect-Precedent-Applying-the-Proper-Perspective-to-Copyright-2023-Wis.-L.-Rev.-1987.pdf)

### Inferences

- None of the API documents read says it applies to a page that uses no YouTube API. Their own wording ties them to "accessing and using the YouTube API Services" and to an "API Client". A page that only hot-links `i.ytimg.com` files and links to watch pages is, on that wording, governed by the general Terms of Service rather than the Developer Policies. The moment a build step calls the Data API (for titles, view counts or thumbnail lists), the Developer Policies apply to what is shown.
- If the Developer Policies do apply, three design choices in a picture-led page touch them directly: cropping or drawing over a thumbnail (the guide says the thumbnail "must not be altered" and must be "visible ... and unmodified"), attribution (each YouTube item must be clearly marked as from YouTube when mixed with Roblox or Steam art), and freshness (stored data must be refreshed or deleted after 30 days).
- Expected practice, read across the documents: show the thumbnail unaltered, show the title, link the tile to the YouTube watch page, make YouTube the visible source, and do not use the YouTube name or logo as the page's own branding.
- In the terms of the commentary, hot-linking and self-hosting are different acts: hot-linking leaves no copy on the site's own server (the situation the server test addresses in the Ninth Circuit), while downloading thumbnails at build time makes and serves copies, which leans on fair use or permission. The commentary shows courts outside the Ninth Circuit do not all accept the server test.
- The fair use cases involved search engines pointing users to the source. A tile that links to the original video, at reduced size, used for internal analysis, is closer to those facts than a full-screen copy with no link; a full-screen detail view is the part furthest from the "small pointer" reasoning.

### Gaps

- The Developer Policies and API Terms pages show no "last updated" date; the only dated clause is the one starting June 1, 2026.
- No YouTube document was found that speaks directly to hand-built `i.ytimg.com` thumbnail URLs on a third-party page.
- Whether the Hunley rehearing request went anywhere, whether the Second Circuit has ruled on the server test, and a reported Fifth Circuit decision on embedding were surfaced by search but not verified. — pointers: [Paul Hastings note](https://paulhastings.com/insights/attorney-authored/recent-rulings-on-embedding-foreshadow-circuit-split-what-does-that-mean-for), [Proskauer server-test posts](https://newmedialaw.proskauer.com/tag/server-test/)
- The effect of Andy Warhol Foundation v. Goldsmith (2023) on thumbnail fair use was not researched.
- Only US commentary was reviewed. No EU or UK sources.

## 3. Roblox: getting a game's icon and wide thumbnails, and what the terms say

### Takeaway

Roblox's public thumbnails endpoints return square icons up to 512x512 and 16:9 thumbnails up to 768x432 for a universe id (or an icon straight from a place id) with no sign-in, in PNG, JPEG or WebP. The JSON endpoints do not allow cross-origin reads from a third-party page, so the lookup has to happen at build time; the returned `tr.rbxcdn.com` image URLs do load cross-origin. Whether those URLs are permanent is undocumented (they carry a `180DAY-` prefix), so re-resolve them on every build.

### Cited Findings

**Endpoints and parameters**

- Roblox's reference lists these `thumbnails.roblox.com` endpoints as Stable: `GET /v1/games/icons` ("Fetches game icon URLs for a list of universes' root places"; ids that are not valid universes are dropped; result order is not guaranteed, match on `targetId`), `GET /v1/games/multiget/thumbnails` (thumbnail URLs for a list of universe ids, with `countPerUniverse`), `GET /v1/games/{universeId}/thumbnails` (by thumbnail id), `GET /v1/places/gameicons` (icons for place ids) and `POST /v1/batch` (mixed types and sizes). — [Roblox Creator Hub, Thumbnails v1](https://create.roblox.com/docs/cloud/legacy/thumbnails/v1); [Thumbnails feature index](https://create.roblox.com/docs/cloud/reference/features/thumbnails.md)
- The feature index marks these as legacy pages and lists `games.roblox.com/v2/games/{universeId}/media` as the current media listing (v1 is deprecated). — [Thumbnails feature index](https://create.roblox.com/docs/cloud/reference/features/thumbnails.md)
- Place id to universe id: `GET https://apis.roblox.com/universes/v1/places/{placeId}/universe` returned `{"universeId":383310974}` for place 920587237. — direct probe, [place to universe](https://apis.roblox.com/universes/v1/places/920587237/universe)
- Icon call that worked without sign-in: `/v1/games/icons?universeIds=<id>&returnPolicy=PlaceHolder&size=512x512&format=Png&isCircular=false`. Response shape: `{"data":[{"targetId":383310974,"state":"Completed","imageUrl":"https://tr.rbxcdn.com/180DAY-<hash>/512/512/Image/Png/noFilter","version":"TN3"}]}`. — direct probe, [games/icons](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&returnPolicy=PlaceHolder&size=512x512&format=Png&isCircular=false)
- Wide thumbnail call that worked without sign-in: `/v1/games/multiget/thumbnails?universeIds=<id>&countPerUniverse=10&defaults=true&size=768x432&format=Webp&isCircular=false`. It returned several thumbnails per universe, each with `targetId`, `state`, `imageUrl` and `version`. — direct probe, [multiget thumbnails](https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=383310974&countPerUniverse=10&defaults=true&size=768x432&format=Webp&isCircular=false)
- An icon can be fetched from a place id with no universe lookup: `/v1/places/gameicons?placeIds=<placeId>&size=256x256&format=Png`. — direct probe, [places/gameicons](https://thumbnails.roblox.com/v1/places/gameicons?placeIds=920587237&returnPolicy=PlaceHolder&size=256x256&format=Png&isCircular=false)
- `games.roblox.com/v2/games/{universeId}/media` lists a game's images and preview video with `imageId`, `approved` and an `altText` field (empty in the sample). — direct probe, [games v2 media](https://games.roblox.com/v2/games/383310974/media)

**Sizes and formats (direct probe; the official page defers to "documentation for valid thumbnail size")**

- Game icons accepted 50x50, 128x128, 150x150, 256x256, 420x420 and 512x512; 1024x1024 was rejected with HTTP 400, code 3, "The requested size is invalid." — direct probe, [512x512](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=512x512&format=Webp&isCircular=false), [1024x1024 (400)](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=1024x1024&format=Png&isCircular=false)
- Game thumbnails accepted 768x432, 576x324, 480x270, 384x216 and 256x144 (all 16:9); 1280x720 and 1920x1080 were rejected with the same error. — direct probe, [768x432](https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=383310974&countPerUniverse=3&defaults=true&size=768x432&format=Png&isCircular=false), [1280x720 (400)](https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=383310974&countPerUniverse=3&defaults=true&size=1280x720&format=Png&isCircular=false)
- `format=Png`, `Jpeg` and `Webp` were all accepted on both endpoints. A 512x512 PNG icon was 315,857 bytes; a 768x432 WebP thumbnail was 63,698 bytes. — direct probe, [PNG icon](https://tr.rbxcdn.com/180DAY-1a37a7571350d45f22ae0b2f220e0e6f/512/512/Image/Png/noFilter), [WebP thumbnail](https://tr.rbxcdn.com/180DAY-d4ed2f3db5d82bab32013b42dd60cea8/768/432/Image/Webp/noFilter)
- Valid sizes differ by endpoint, and Roblox staff have said sizes are not meant to carry across endpoints. — [DevForum, inconsistent thumbnail size handling](https://devforum.roblox.com/t/inconsistent-thumbnail-size-handling-across-endpoints/3933276)

**Limits, rate limits, sign-in and CORS**

- 100 universe ids in one icons request worked; 101 returned HTTP 400 "There are too many requested Ids." — direct probe, [games/icons](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=150x150&format=Webp)
- Responses carried rate-limit headers: `x-ratelimit-limit: 1200, 1200;w=60` on `/v1/games/icons` and `x-ratelimit-limit: 60, 60;w=60` on `/v1/games/multiget/thumbnails`, with `x-ratelimit-remaining` and `x-ratelimit-reset` counting down. These numbers are not in the documentation pages read. — direct probe, [icons](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=150x150&format=Webp), [multiget](https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=383310974&countPerUniverse=1&size=768x432&format=Webp)
- The API responds with the header `x-terms-message: Terms apply https://rblx.co/TOU.` — direct probe, [games/icons](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=150x150&format=Webp)
- CORS: a request with `Origin: https://example.com` got no `Access-Control-Allow-Origin` header; the same request with `Origin: https://www.roblox.com` got `Access-Control-Allow-Origin: https://www.roblox.com` and `Access-Control-Allow-Credentials: true`. A browser script on a third-party page therefore cannot read the JSON. — direct probe, [games/icons](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=150x150&format=Webp)
- Community reports match: browser `fetch` to the thumbnails API fails on CORS while server-side calls work. — [DevForum, CORS policy error using Thumbnail API](https://devforum.roblox.com/t/cors-policy-error-using-thumbnail-api/2568359)
- On November 3, 2023 a poster speaking for Roblox answered a request to open CORS on read-only APIs: "we're going to supply Open Cloud equivalents for Thumbnail/Avatar/User API", with no firm timeline. — [DevForum, allowing cross-origin requests on read-only APIs](https://devforum.roblox.com/t/allowing-cross-origin-requests-cors-on-certain-read-only-apis/2669755)

**The returned image URLs**

- `tr.rbxcdn.com` images returned 200 with and without Origin and Referer headers, with `Access-Control-Allow-Origin: *` and `Cache-Control: max-age=31536000` (one year). — direct probe, [CDN image](https://tr.rbxcdn.com/180DAY-d4ed2f3db5d82bab32013b42dd60cea8/768/432/Image/Webp/noFilter)
- The URL path encodes a `180DAY-` prefix, a hash, the size and the format. Changing the requested size or format changed only those path parts (PNG and WebP shared a hash; JPEG had a different hash). — direct probe, [games/icons 256 PNG](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=256x256&format=Png&isCircular=false), [256 JPEG](https://thumbnails.roblox.com/v1/games/icons?universeIds=383310974&size=256x256&format=Jpeg&isCircular=false)
- Community reports of failure states: thumbnails returned with `state: "Pending"` and an empty `imageUrl`; games missing from multiget results; moderated assets returning a "blocked" placeholder image with status 200. — [DevForum, state Pending](https://devforum.roblox.com/t/thumbnails-api-returns-state-pending-for-many-users-avatar-endpoint-broken/4100517); [DevForum, multiget missing data](https://devforum.roblox.com/t/issue-with-roblox-multigetthumbnails-api-%E2%80%93-missing-data-for-specific-games/3675082); [DevForum, moderated asset thumbnails](https://devforum.roblox.com/t/thumbnails-of-moderated-assets-including-decals-can-be-used-in-game/3882508)

**Terms and brand guidance**

- Roblox's "Name and Logo Community Usage Guidelines" page could not be fetched (HTTP 403). A search summary of it says: creators and brand partners may use the "Now on Roblox" badge in off-platform digital promotion under the usage rules; non-commercial digital uses that follow the guidelines do not need Roblox's approval; the full Roblox logo is not allowed for general use on creative materials other than as part of the official badge. This is second-hand. — [Roblox Help, Name and Logo Community Usage Guidelines](https://en.help.roblox.com/hc/articles/115001708126)
- A Roblox announcement about its licensing programme says the brand guidelines apply to thumbnails, trailers, social posts and advertisements when avatar characters are used commercially, and points to an approval request form for unclear cases (as summarised by search). — [DevForum, Update to Roblox Licensing Program and Brand Guidelines](https://devforum.roblox.com/t/update-to-roblox-licensing-program-brand-guidelines/1843674)
- Roblox updated its Terms of Use in November 2026; the announcement mentions clarifying Roblox's role in how user generated content is provided on the platform (as summarised by search). — [DevForum, Updates to the Roblox Terms of Use, November 2026](https://devforum.roblox.com/t/updates-to-the-roblox-terms-of-use-november-2026/4907620)

### Inferences

- The dependable pattern for a static site: at build time, for each place id call `apis.roblox.com/universes/v1/places/{id}/universe`, then one batched `/v1/games/icons` call (up to 100 ids) and one batched `/v1/games/multiget/thumbnails` call with `size=768x432&format=Webp&countPerUniverse=1`, and write the returned `tr.rbxcdn.com` URLs into the page. The page itself then needs no script for Roblox art.
- 768x432 is the largest wide Roblox picture the public endpoint gives. On a large 16:9 tile on a high-density screen, or in a full-screen view, it will look soft next to a 1280x720 YouTube thumbnail.
- The `180DAY-` prefix suggests the URL is tied to a time window, and a one-year cache header does not prove the URL itself lasts. Treat the URLs as valid for the current build only and resolve them again on each deploy; a twice-weekly rebuild is far inside any 180-day window.
- A build should check `state === "Completed"` and a non-empty `imageUrl` before using a result, and fall back to the icon or to a plain tile when a thumbnail is Pending, blocked or missing.
- Game icons and thumbnails are made by each game's creator, not by Roblox, so Roblox's logo guidelines mostly govern use of Roblox's own name and marks. What a third party may do with a creator's thumbnail is a question for the Terms of Use, which were not read first-hand here.

### Gaps

- The official per-endpoint parameter pages (allowed `size` and `format` values, `returnPolicy` values, id limits, rate limits) did not render through the fetch tool; the sizes, limits and rate-limit numbers above come from probes, not documentation.
- What the `180DAY-` prefix means and whether old `tr.rbxcdn.com` URLs stop working is undocumented. DevForum threads on CDN hashes mention older `30DAY-` prefixes but do not explain expiry. — [DevForum, how are CDN hashes calculated](https://devforum.roblox.com/t/how-are-roblox-cdn-hashes-calculated/2545118); [DevForum, how to work out the hash](https://devforum.roblox.com/t/roblox-cdn-how-to-work-out-the-hash/2731447)
- Roblox's Terms of Use and brand guideline pages were not read first-hand (403). No statement was found that speaks directly to a third-party site showing game icons or thumbnails.
- Whether the promised Open Cloud thumbnail endpoints now exist, with stated limits, was not confirmed.
- Only one universe was probed, so behaviour for games with no uploaded thumbnails (the `defaults=true` case) was not observed.

## 4. Steam image URL patterns and terms, and Fortnite / Epic sources

### Takeaway

Steam serves predictable per-app files (header 460x215, main capsule 616x353, library capsule 600x900, library hero 1920x620 and 3840x1240), but for recently released apps the old un-hashed file paths often return 404; the reliable route is to read the hashed paths from Steam's store API at build time. Nothing on Steam's standard list is exactly 16:9 except screenshots; the main capsule (616x353, or 1232x706 at 2x) is closest. For Fortnite, Epic's official island data API returns no pictures at all, and Epic's Fan Content Policy is the governing text for using its artwork.

### Cited Findings

**Steam: official asset sizes (what developers upload)**

- Store assets: Header Capsule 920x430; Small Capsule 462x174 (120x45 and 184x69 are generated); Main Capsule 1232x706; Vertical Capsule 748x896; Page Background 1438x810; screenshots at least 1920x1080 at 16:9. — [Steamworks, Store Graphical Assets](https://partner.steamgames.com/doc/store/assets/standard)
- Library assets: Library Capsule "600px x 900px (an additional half-size 300px x 450px PNG will be auto-generated from larger file)"; Library Header 920x430; Library Hero "3840px x 1240px (an additional half-size 1920px x 620px PNG will be auto-generated from larger file)", no text allowed, safe area 860x380; Library Logo 1280 wide and/or 720 tall on a transparent background. — [Steamworks, Library Assets](https://partner.steamgames.com/doc/store/assets/libraryassets)
- In August 2024 Steam began accepting larger capsule sizes and stopped accepting the old dimensions for new uploads; older assets did not have to be re-uploaded. — [Game Developer report](https://gamedeveloper.com/business/steam-increases-store-image-requirements-details-phase-out-of-old-specs)

**Steam: URL patterns and what they returned (direct probe)**

Base paths that both worked: `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/<file>` and `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/<appid>/<file>` (`shared.fastly.steamstatic.com` and `shared.cloudflare.steamstatic.com` served the same files).

| File | Pixels served | Shape |
|---|---|---|
| `header.jpg` | 460x215 | about 2.14:1 |
| `header_2x.jpg` (hashed path) | 920x430 | about 2.14:1 |
| `header_292x136.jpg` | 292x136 | about 2.15:1 |
| `capsule_616x353.jpg` | 616x353 | about 1.75:1 (near 16:9) |
| `capsule_616x353_2x.jpg` (hashed path) | 1232x706 | about 1.75:1 |
| `capsule_231x87.jpg`, `capsule_184x69.jpg`, `capsule_sm_120.jpg` | 231x87, 184x69, 120x45 | about 2.66:1 |
| `hero_capsule.jpg` / `_2x` | 374x448 / 748x896 | portrait |
| `library_600x900.jpg` | 300x450 (despite the name) | 2:3 portrait |
| `library_600x900_2x.jpg` | 600x900 | 2:3 portrait |
| `library_hero.jpg` / `library_hero_2x.jpg` | 1920x620 / 3840x1240 | about 3.1:1 |
| `library_header.jpg` / `_2x` (newer apps only) | 460x215 / 920x430 | about 2.14:1 |
| `logo.png` / `logo_2x.png` | up to 640x360 / 1280x720, transparent | varies |
| `page_bg_generated_v6b.jpg`, `page_bg_raw.jpg` | 1438x810 | 16:9, blurred or tinted backdrop |

Sources: [app 730 header](https://cdn.cloudflare.steamstatic.com/steam/apps/730/header.jpg), [capsule_616x353](https://cdn.cloudflare.steamstatic.com/steam/apps/730/capsule_616x353.jpg), [library_600x900](https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_600x900.jpg), [library_600x900_2x](https://cdn.cloudflare.steamstatic.com/steam/apps/730/library_600x900_2x.jpg), [library_hero](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/library_hero.jpg), [page background](https://cdn.cloudflare.steamstatic.com/steam/apps/730/page_bg_generated_v6b.jpg).

- Un-hashed paths are not reliable for newer apps. For two older apps (730 and 1245620) every un-hashed file probed except `library_header` returned 200. For app 3527290, `header.jpg`, every capsule, `library_600x900` and `logo.png` returned 404 at the un-hashed path; only `library_hero` worked. For apps 3241660 and 3164500, `header.jpg`, the library files, `logo.png` and the page background worked but every capsule file (`capsule_616x353.jpg`, the small capsules and `hero_capsule.jpg`) returned 404. — direct probe, [3527290 header (404)](https://cdn.cloudflare.steamstatic.com/steam/apps/3527290/header.jpg), [3241660 capsule (404)](https://cdn.cloudflare.steamstatic.com/steam/apps/3241660/capsule_616x353.jpg), [3241660 header (200)](https://cdn.cloudflare.steamstatic.com/steam/apps/3241660/header.jpg)
- The store's `appdetails` endpoint returns the working, hashed URL: for app 3527290, `header_image` was `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/<40-hex-hash>/header.jpg?t=<number>`, plus `capsule_image` (231x87) and `capsule_imagev5` (184x69). For app 3241660 the header file was named `header_alt_assets_3.jpg`, so file names can vary as well. — direct probe, [appdetails 3527290](https://store.steampowered.com/api/appdetails?appids=3527290&filters=basic), [appdetails 3241660](https://store.steampowered.com/api/appdetails?appids=3241660&filters=basic)
- `IStoreBrowseService/GetItems` on `api.steampowered.com`, called with no key and `include_assets`, returned an `assets` object with `asset_url_format` (`steam/apps/<appid>/${FILENAME}?t=<number>`) and hashed names for `header`, `header_2x`, `main_capsule`, `main_capsule_2x`, `small_capsule`, `hero_capsule`, `library_capsule`, `library_capsule_2x`, `library_hero` and `library_hero_2x`. Joined to `https://shared.akamai.steamstatic.com/store_item_assets/`, every one returned 200 at the sizes in the table. — direct probe, [GetItems](https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=%7B%22ids%22%3A%5B%7B%22appid%22%3A3527290%7D%5D%2C%22context%22%3A%7B%22language%22%3A%22english%22%2C%22country_code%22%3A%22US%22%7D%2C%22data_request%22%3A%7B%22include_assets%22%3Atrue%7D%7D), [hashed header](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/31bac6b2eccf09b368f5e95ce510bae2baf3cfcd/header.jpg)
- Image hosts send `Access-Control-Allow-Origin: *`. Cache lifetimes: 7 days on `cdn.cloudflare.steamstatic.com` (`max-age=604800`), about 10 years on `shared.akamai.steamstatic.com` (`max-age=314703770`). A hashed URL worked without its `?t=` parameter. — direct probe, [cloudflare host](https://cdn.cloudflare.steamstatic.com/steam/apps/730/header.jpg), [shared.akamai host](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/header.jpg)
- `appdetails` and `GetItems` responses carried no `Access-Control-Allow-Origin` header for a third-party origin; `appdetails` is cached for an hour (`max-age=3600`). — direct probe, [appdetails 730](https://store.steampowered.com/api/appdetails?appids=730&filters=basic)
- Measured weights: `header.jpg` 39 KB, `header_2x` 120 KB, `capsule_616x353` 71 KB, `capsule_616x353_2x` 242 KB, `library_hero` 352 KB, `library_hero_2x` 1.79 MB (app 3527290). — direct probe, [library_hero_2x](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3527290/d75184257596a3d2b402c58db0ef28844804e952/library_hero_2x.jpg)

**Steam: terms**

- The Steam Web API Terms of Use ("Last updated July 2010") license "Steam Data", defined as "certain data regarding Steam and games available via Steam"; limit use to "one hundred thousand (100,000) calls to the Steam Web API per day"; bar presenting Steam Data so that an application appears "endorsed or affiliated with Valve or Steam"; and say "You shall not tag links to Valve hereunder with a 'nofollow' attribute." They are written around an API key that must be kept confidential. — [Steam Web API Terms of Use](https://steamcommunity.com/dev/apiterms)
- Valve's branding guidelines say Steam trademarks may not be primary or prominent features of non-Valve materials, must not suggest sponsorship, endorsement or affiliation, and give a required trademark attribution line (as summarised by search). — [Steamworks, Steam Branding Guidelines](https://partner.steamgames.com/doc/marketing/branding)
- No Valve page was found that grants or denies third-party sites permission to show a game's store artwork; store art belongs to each game's publisher. — [Steamworks, Store Graphical Assets](https://partner.steamgames.com/doc/store/assets/standard) (page contains no third-party use rule)

**Fortnite / Epic**

- Epic's public Fortnite island data API returned island records with only `code`, `creatorCode`, `title`, `createdIn` and `tags`. There are no image fields. It sends `Access-Control-Allow-Origin: *`. — direct probe, [islands list](https://api.fortnite.com/ecosystem/v1/islands?size=2), [single island](https://api.fortnite.com/ecosystem/v1/islands/1885-3563-6776)
- Island pages on fortnite.com returned HTTP 403 with a bot challenge to a plain scripted request, so their preview images cannot be read by a simple build script. — direct probe, [island page](https://www.fortnite.com/creative/island-codes/1885-3563-6776)
- Epic's Fan Content Policy (text seen through search excerpts; direct fetch was blocked) defines Fan Content as personal, non-commercial fan art "based on the Epic IP" and includes freely accessible fan websites and apps. Quoted clauses: "1.4 Fan Content must have no commercial (i.e., monetary) objective."; "1.5 Epic, in its sole discretion, can revoke your permission to create Fan Content at any time and for any reason."; "1.6 You may not say nor imply that your Fan Content is endorsed or approved by Epic."; "1.8 You may not create or use any Fan Content in a manner that could cause people to believe that it is an official Epic production."; "1.10 You must display the following disclaimer on or in connection with your Fan Content, including on any web page containing your Fan Content". — [Epic Games Fan Content Policy](https://www.epicgames.com/site/fan-art-policy); [legal.epicgames.com copy](https://legal.epicgames.com/epicgames/fan-art-policy)
- Epic's help centre says any use of Fortnite or Epic Games images or content must fall within the Fan Content Policy, even where no money is made (as summarised by search). — [Epic Games Help](https://www.epicgames.com/help/c-202300000001619/c-202300000001672/can-i-use-fortnite-and-epic-games-images-or-content-on-my-website-or-for-personal-projects-a202300000017076)

### Inferences

- For Steam, resolve at build time: call `appdetails` (or `GetItems` with `include_assets`) once per app id and write the returned hashed URLs into the page. Hand-built `…/steam/apps/<id>/header.jpg` URLs will silently break for a share of 2025 and later releases.
- For a large 16:9 tile, the closest Steam picture is the main capsule (`capsule_616x353`, and `_2x` at 1232x706): it is 1.75:1, so a 16:9 box crops about 1% off the top and the bottom. It carries the game's logo, which suits a recognisable tile. The header (2.14:1) loses about 17% of its width in a 16:9 crop. The library hero (3.1:1, no text allowed) suits a full-width banner in a detail view, not a tile. Screenshots are the only true 16:9, 1920x1080 option; they are listed in the full `appdetails` response, which was not probed for them here.
- `library_600x900.jpg` being 300x450 is a trap: use the `_2x` file for anything larger than a small portrait card.
- Hashed Steam URLs with decade-long cache lifetimes are effectively permanent for that version of the artwork; when a publisher changes art the hash changes, so a rebuild picks up the new one and the old URL may or may not keep working.
- For Fortnite there is no official machine-readable source of island or key art found in this research. Options are a manual one-off pick of an image for each idea, or leaving Fortnite ideas without platform art. Unofficial community APIs and sites exist but were not evaluated and carry no Epic terms.
- A page that shows Epic artwork would, on the policy's wording, need the disclaimer and must not look official. An internal working page is still "a web page containing" the content.

### Gaps

- The exact wording of Epic's required disclaimer (clause 1.10) was not retrieved; both policy URLs refused the fetch tool. Read it in a browser before using any Epic art.
- Whether Epic's policy covers artwork made by island creators (rather than by Epic) is not stated in the excerpts seen.
- No official documentation was found for the Steam storefront `appdetails` endpoint; its behaviour here is from probes. Whether keyless `GetItems` calls are intended for public use, and what limits apply, was not found.
- No community or official source was found that describes when Steam moved store assets into hashed folders; the pattern above is from probes of five apps only.
- Steam screenshot URLs (`path_thumbnail`, `path_full`) and their sizes were not probed.

## 5. Loading 60 to 120 large pictures fast on a static page

### Takeaway

The well-supported recipe is: fixed `width` and `height` (or CSS `aspect-ratio`) on every image, no lazy-loading and `fetchpriority="high"` for the one or two tiles most likely to be the largest above the fold, native `loading="lazy"` for everything else, a `preconnect` to the thumbnail host, and right-sized files through `srcset`. Chrome starts fetching lazy images 1,250 px before they scroll into view on fast connections, and Google's own guidance says the best case for the largest picture is to serve it from the page's own origin.

### Cited Findings

**Native lazy loading**

- Chrome's distance thresholds are fixed in the browser and cannot be changed by a page. In July 2020 they were lowered from 3,000 px to 1,250 px on fast (4G) connections and from 4,000 px to 2,500 px on 3G or slower. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- Measured by Chrome: on 4G, 97.5% of lazy-loaded images were fully loaded within 10 ms of becoming visible; on slow 2G, 92.6%. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- Images need dimensions: without `width` and `height` they start as 0x0, so a whole gallery can appear to fit in the viewport and the browser may load all of it; dimensions also prevent layout shift. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- Do not lazy-load images likely to be visible at load, especially the largest one. `loading="eager"` is the default and adds no speed. `loading` works only on `<img>` (and `<iframe>`), not CSS backgrounds. Images with `display: none` are not loaded; `opacity: 0` images are. Since Chrome 121, horizontally scrolled images use the same thresholds as vertical ones. Printing loads everything. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- Support: `<img loading>` in Chrome 77, Edge 79, Firefox 75, Safari 15.4. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)
- Across the HTTP Archive at the 90th percentile, sites send over 5 MB of images. — [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)

**Largest Contentful Paint (LCP) guidance and measured effects**

- Good LCP is 2.5 seconds or less for at least 75% of visits; over 4.0 seconds is poor. Suggested split: time to first byte about 40%, resource load delay under 10%, resource load duration about 40%, element render delay under 10%. — [web.dev, Optimize LCP (updated March 31, 2025)](https://web.dev/articles/optimize-lcp)
- The LCP image should be in the HTML source (`src` or `srcset` on an `<img>`), should never be lazy-loaded ("will always lead to unnecessary resource load delay"), and should carry `fetchpriority="high"`; setting high priority on more than one or two images makes it unhelpful. — [web.dev, Optimize LCP](https://web.dev/articles/optimize-lcp)
- Images on another origin need a new connection before loading starts; `preconnect` reduces that cost; the page says the best option is to serve images from the same origin as the HTML, and that an image CDN that proxies through the site's origin is a good option. — [web.dev, Optimize LCP](https://web.dev/articles/optimize-lcp)
- Correlation study: median 75th-percentile LCP was 2,922 ms on pages without native lazy loading and 3,546 ms on pages with it. In a controlled test (June 25, 2021, median of 9 runs) on WordPress archive pages, turning lazy loading off improved LCP by 13% on desktop (2,029 to 1,759 ms) and 15% on mobile (1,657 to 1,403 ms) but increased image bytes by 103% to 233%; lazy-loading everything except above-the-fold images was 14% to 18% faster than the default with no extra bytes. — [web.dev, The performance effects of too much lazy loading](https://web.dev/articles/lcp-lazy-loading)

**Fetch priority**

- In Chrome images start at Low priority and are raised to High once layout shows they are in the viewport; since Chrome 117 the first five large images (over 10,000 square px) start at Medium. `fetchpriority` is a hint with values `high`, `low`, `auto`. — [web.dev, Optimize resource loading with the Fetch Priority API](https://web.dev/articles/fetch-priority)
- Measured: Google Flights' LCP improved from 2.6 s to 1.9 s after marking its LCP image high priority; another app cut page load time by about 2 seconds by lowering the priority of images not shown at load. — [web.dev, Fetch Priority API](https://web.dev/articles/fetch-priority)
- In a carousel only the first visible image needs higher priority; off-screen ones can be `fetchpriority="low"`. Combining `loading="lazy"` with `fetchpriority="high"` still delays the image while off-screen. Support: Chrome 102, Edge 102, Firefox 132, Safari 17.2. — [web.dev, Fetch Priority API](https://web.dev/articles/fetch-priority); [web.dev, Browser-level image lazy loading](https://web.dev/articles/browser-level-image-lazy-loading)

**Decoding**

- `decoding` is a hint about whether the browser should finish decoding an image before presenting other updates; `async` "may avoid holding up other content from displaying if the decoding time is long." For swapping a displayed image for a new one, MDN recommends `HTMLImageElement.decode()`, which resolves once the image is downloaded and decoded so it can be inserted without a blank flash. — [MDN, HTMLImageElement.decoding](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decoding)

**content-visibility**

- `content-visibility: auto` lets the browser skip layout and paint for off-screen sections until they approach the viewport; it needs `contain-intrinsic-size` (for example `auto 300px`, where `auto` remembers the last rendered size) so skipped sections keep their height. — [web.dev, content-visibility](https://web.dev/articles/content-visibility)
- Measured in the article's example: rendering time on first load fell from 232 ms to 30 ms (about 7 times). — [web.dev, content-visibility](https://web.dev/articles/content-visibility)
- Skipped content stays in the DOM and accessibility tree and remains findable with find-in-page. Support: Chrome 85, Edge 85, Firefox 125, Safari 18; Baseline newly available from September 15, 2025. — [web.dev, content-visibility](https://web.dev/articles/content-visibility)

**Placeholders without a build-time image pipeline**

- A 2025 technique encodes a blurry placeholder in one CSS custom property on the `<img>` (an integer packing a base colour and six brightness values in 20 bits) and paints it with shared CSS radial gradients; one stylesheet serves every image. — [Lean Rada, Minimal CSS-only blurry image placeholders](https://leanrada.com/notes/css-only-lqip/); [Simon Willison's note, April 3, 2025](https://simonwillison.net/2025/Apr/3/minimal-css-only-blurry-image-placeholders/)
- The simplest placeholder is a single dominant background colour per image, with no script. — [placeholder strategies guide](https://camoa.github.io/dev-guides/media/image-media-craft/placeholder-strategies)
- Netlify's Image CDN can return a BlurHash string for an image (`fm=blurhash`) and resize or convert remote images on request (see section 6). — [Netlify docs, Image CDN overview](https://docs.netlify.com/build/image-cdn/overview/)

**Facts about the thumbnail hosts that affect loading (direct probe)**

- `i.ytimg.com` advertises HTTP/3, allows any origin, and caches for two hours; a single host serves every YouTube thumbnail. — direct probe, [i.ytimg.com thumbnail](https://i.ytimg.com/vi/6C-xmYnZ_Rc/mqdefault.jpg)
- File weights per tile are in the section 1 table: roughly 12 to 18 KB at 320 wide, 55 to 100 KB at 640 wide, 165 to 340 KB at 1280 wide. — direct probe, [maxresdefault](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg)

### Inferences

- Weight budget, from the measured sizes: 120 tiles all at `maxresdefault` JPEG is roughly 23 to 41 MB; all at WebP `maxresdefault` roughly 20 to 24 MB; all at WebP `sddefault` roughly 7 MB; all at `mqdefault` roughly 1.5 to 2 MB. Serving 1280-wide files to every tile is not workable; `srcset` with `sizes` matched to the real tile width, plus lazy loading, is what keeps the page light.
- Suggested markup for a grid tile, combining the cited guidance: `<img src=".../mqdefault.jpg" srcset=".../mqdefault.jpg 320w, .../sddefault.jpg 640w, .../maxresdefault.jpg 1280w" sizes="(min-width: 1200px) 33vw, (min-width: 700px) 50vw, 100vw" width="1280" height="720" loading="lazy" decoding="async" alt="...">` inside a box with `aspect-ratio: 16 / 9` and `object-fit: cover`. The first row drops `loading="lazy"`; the single largest above-the-fold tile adds `fetchpriority="high"`.
- Add `<link rel="preconnect" href="https://i.ytimg.com">` in the head (and one each for `tr.rbxcdn.com` and the Steam image host if those appear above the fold). Plain image requests do not need the `crossorigin` attribute on the preconnect.
- With Chrome's 1,250 px threshold and tiles around 300 to 400 px tall, native lazy loading fetches about three to four rows ahead of the viewport, which is enough that tiles are normally loaded before they scroll in; no script-based lazy loader is needed.
- `content-visibility: auto` on each section of the page (per idea or per row group) with `contain-intrinsic-size: auto <estimated height>` cuts first render work on a 120-tile page and keeps scroll height stable. It does not replace lazy loading; the two address different costs (rendering work and network fetches).
- For the full-screen detail view, create the large image off-screen, `await img.decode()`, then swap it in; show the already-loaded small tile image scaled up underneath in the meantime. That gives an instant, slightly soft picture that sharpens, with no blank frame.
- For placeholders with no image pipeline, the cheapest route that fits a Node build is a dominant colour per tile computed at build time from the 120x90 `default.jpg` (2 to 5 KB each) and written as an inline `background-color`; the CSS-only gradient placeholder is the next step up and also needs only one integer per image.
- Because all three image hosts return real pixel sizes that are known in advance (section 1, 3 and 4 tables), `width` and `height` can be written for every image and layout shift from images can be zero.

### Gaps

- No measured results were found for this exact case (a grid of 60 to 120 hot-linked YouTube thumbnails). The numbers above come from general studies.
- Safari's and Firefox's lazy-loading distances are not documented in the sources read.
- The web.dev lazy-loading and fetch-priority pages show no last-updated date.
- Whether a CSS-only gradient placeholder affects how LCP is measured was raised in a forum discussion but not settled. — [Drupal discussion](https://www.drupal.org/node/3523781)
- AVIF is not offered by `i.ytimg.com` on the paths probed; only JPEG and WebP were found.

## 6. Self-hosting the pictures at build time versus hot-linking

### Takeaway

Self-hosting is somewhat better for first-paint speed and for freezing what a thumbnail looked like when an idea was written, but it is worse on terms (it makes and serves copies, and YouTube's rules restrict downloading and limit storage) and it moves every image request and byte onto Netlify's credit meter. Hot-linking keeps the pictures current, costs nothing on Netlify, and its failure mode is a known grey placeholder that can be detected.

### Cited Findings

**Speed**

- Google's guidance: a cross-origin image needs an extra connection before it can load; `preconnect` reduces this; "the best option" is to serve the image from the same origin as the HTML. — [web.dev, Optimize LCP](https://web.dev/articles/optimize-lcp)
- `i.ytimg.com` sets a two-hour cache lifetime with an ETag, so a returning visitor's browser re-checks thumbnails after two hours. — direct probe, [i.ytimg.com thumbnail](https://i.ytimg.com/vi/6C-xmYnZ_Rc/maxresdefault.jpg)
- Roblox and Steam image hosts set cache lifetimes of one year and of 7 days to about 10 years. — direct probe, [tr.rbxcdn.com](https://tr.rbxcdn.com/180DAY-d4ed2f3db5d82bab32013b42dd60cea8/768/432/Image/Webp/noFilter), [shared.akamai.steamstatic.com](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/header.jpg)

**Reliability**

- A thumbnail can change: creators can run A/B tests of up to three thumbnails for up to two weeks, after which one is shown to everyone. — [YouTube Help, Test and compare](https://support.google.com/youtube/answer/13861714)
- A missing thumbnail file returns a 120x90 grey image with status 404, cached for 30 seconds. — direct probe, [missing file](https://i.ytimg.com/vi/jNQXAC9IVRw/maxresdefault.jpg)
- Roblox thumbnail results can come back Pending with no URL, or as a blocked placeholder after moderation. — [DevForum, state Pending](https://devforum.roblox.com/t/thumbnails-api-returns-state-pending-for-many-users-avatar-endpoint-broken/4100517); [DevForum, moderated asset thumbnails](https://devforum.roblox.com/t/thumbnails-of-moderated-assets-including-decals-can-be-used-in-game/3882508)

**Terms**

- YouTube's Terms of Service bar reproducing, downloading, distributing or displaying Content except as the Service expressly authorises or with written permission. — [YouTube Terms of Service](https://www.youtube.com/static?template=terms)
- For API clients, stored API data must be deleted or refreshed after 30 calendar days, the most current data must be shown, and thumbnails must not be altered. — [Developer Policies](https://developers.google.com/youtube/terms/developer-policies); [Complying with YouTube's Developer Policies](https://developers.google.com/youtube/terms/developer-policies-guide)
- In the Ninth Circuit's "server test", a site that links in-line to an image stored on another server does not display a copy; New York federal trial courts have rejected that test. — [Stanford summary of Hunley v. Instagram](https://fairuse.stanford.edu/case/alexis-hunley-et-al-v-instagram-llc); [Davis Wright Tremaine](https://www.dwt.com/insights/2023/08/server-test-instagram-case-ninth-circuit)

**Netlify limits and costs**

- Accounts created from September 4, 2025 are on credit-based plans. Rates (page last updated August 12, 2026): production deploy 15 credits each (deploy previews and branch deploys 0; failed deploys and rollbacks free); bandwidth 20 credits per GB; web requests 2 credits per 10,000; compute 10 credits per GB-hour. — [Netlify docs, How credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)
- Free plan: 300 credits a month, a hard limit with no auto recharge; when credits run out all projects are paused and visitors see "Site not available". Personal: 1,000 credits a month; Pro: from 3,000. — [Netlify docs, How credits work](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/)
- Bandwidth was listed at 10 credits per GB when credit plans launched; an April 14, 2026 changelog announced updated credit rates. — [Netlify changelog, credit-based plans](https://www.netlify.com/changelog/netlify-pricing-update-introducing-credit-based-plans/); [Netlify changelog, April 2026](https://www.netlify.com/changelog/2026-04-14-pricing-updates-april-2026/)
- Deploy size guidance comes from Netlify's support forum, not its docs: single files over about 10 MB are not well supported; there is a limit of about 54,000 files per directory; staff describe no realistic limit on total file count, though uploads have failed for deploys reaching a few hundred thousand files. — [Netlify forum, maximum object size](https://answers.netlify.com/t/what-is-the-maximum-allowed-object-size/145182); [Netlify forum, website size limit](https://answers.netlify.com/t/free-plan-website-size-limit/2084); [Netlify forum, storage or file count limit](https://answers.netlify.com/t/is-there-a-storage-or-file-count-limit-for-business-plan-hosting/118172)
- Netlify Image CDN: a site can request `/.netlify/images?url=<path or remote URL>&w=<px>&h=<px>&fit=cover&fm=<avif|webp|jpg|png|gif|blurhash>&q=<1-100>`. Remote sources must be allow-listed in `netlify.toml` under `[images] remote_images` as regular expressions. With no `fm`, it negotiates WebP or AVIF from the browser's Accept header. Transformed results are cached at the edge; for remote sources the cache time follows the source's `Cache-Control` (or `CDN-Cache-Control` headers). — [Netlify docs, Image CDN overview](https://docs.netlify.com/build/image-cdn/overview/)

### Inferences

- Arithmetic on the cited rates: a page with 120 self-hosted tiles makes about 121 requests per view. 1,000 views is about 121,000 requests (about 24 credits) plus bandwidth (at 2 MB of pictures per view, 2 GB, 40 credits). With two production deploys a week (about 9 a month, 135 credits), a Free plan's 300 credits would be more than half spent before any traffic. Hot-linking keeps image requests and bytes off Netlify entirely.
- File-count and size limits are not a constraint: a few hundred images of 20 to 350 KB each per deploy is far below anything in the forum guidance.
- Speed: self-hosting removes one extra connection for the first tiles and allows long cache lifetimes; hot-linking with a `preconnect` to a host that supports HTTP/3 is close behind. For a small internal audience the difference is likely tens to low hundreds of milliseconds on first view; this was not measured.
- Reliability cuts both ways. Hot-linked thumbnails always show the creator's current picture (good for "what is working now", bad for a record of what the thumbnail looked like when the idea was written) and can go grey if a video is removed. Self-hosted copies keep the snapshot and never go grey, but go stale after an A/B test or a thumbnail change.
- Terms: self-hosting is the choice that touches the most restrictive wording (download and reproduce in the Terms of Service; the 30-day storage rule if the API is used) and steps outside the server-test reasoning. Hot-linking with a link back to the video is the lower-exposure pattern on the documents read. Netlify's Image CDN sits between the two: no files are committed, but Netlify fetches, transforms and caches copies and serves them from the site's own origin, which is still serving copies and would also "alter" a thumbnail in the Developer Policies' sense if it crops or re-encodes.
- A middle course that needs no copies: hot-link, but have the build verify every picture URL (HEAD request, expect 200) and record the ETag, so a build can flag removed videos and changed thumbnails before the page ships.
- For Roblox and Steam, build-time resolution of URLs is needed anyway (their JSON APIs block cross-origin reads), but that resolves links, not copies; the pictures can still be hot-linked from `tr.rbxcdn.com` and Steam's image hosts, both of which allow it technically.

### Gaps

- How Netlify bills Image CDN transformations under credit plans, and whether it is on every plan, is not stated on the Image CDN page.
- Whether a legacy (pre-September 2025) Netlify account is on credits depends on the account; the site's own plan was not checked.
- No head-to-head speed measurement of hot-linked versus self-hosted thumbnails was found or run.
- How long YouTube keeps serving thumbnails for removed or private videos is unknown (see section 1 gaps).
- Netlify's official docs on maximum file size and file counts were not found; only forum replies.

## 7. Accessibility for a picture-led grid and a full-screen detail view

### Takeaway

Treat each tile as a link whose picture either carries the link's name (alt text says where it goes) or is decorative because the title is already in the link (empty alt). Text laid over pictures must hold 4.5:1 contrast (3:1 for large text) against the worst part of the image, which in practice means a scrim; the detail view should be a native modal `<dialog>` that traps focus, closes on Escape and returns focus to the tile; and zoom or scale animations should be switched off under `prefers-reduced-motion`.

### Cited Findings

**Alt text**

- W3C's decision tree: if an image is in a link or button and the link's purpose would be unclear without it, "Use the `alt` attribute to communicate the destination of the link or action taken." If the image only repeats real text that is nearby (for example a picture inside a link that also contains the title as text), use an empty `alt`. If an image is purely decorative, "Use an empty `alt` attribute." If the image contains text that is not present otherwise, the alt should include that text. — [W3C WAI, An alt Decision Tree](https://www.w3.org/WAI/tutorials/images/decision-tree/)
- Roblox's media listing exposes an `altText` field per game image (empty in the one game probed). — direct probe, [games v2 media](https://games.roblox.com/v2/games/383310974/media)

**Text over pictures**

- WCAG 2.2 success criterion 1.4.3 (level AA): "The visual presentation of text and images of text has a contrast ratio of at least 4.5:1", except "Large-scale text and images of large-scale text have a contrast ratio of at least 3:1"; large means at least 18 point, or 14 point bold. — [W3C, Understanding SC 1.4.3 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Using a background image that does not give enough contrast with the text over it is a documented failure (F83); the quick check is to compare the text with the lightest part of the image for light text, or the darkest for dark text. — [W3C, Failure F83](https://www.w3.org/WAI/WCAG22/Techniques/failures/F83)
- A wide outline that fills in a letter's inner details "acts as a halo and would be considered background", so a solid halo or backing behind text counts as the background for measuring contrast. — [W3C, Understanding SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- Over a gradient, contrast has to hold across the whole letter, not one edge. — [W3C, Technique G18](https://www.w3.org/WAI/WCAG21/Techniques/general/G18)
- A common fix is a semi-transparent dark overlay (for example `rgba(0,0,0,0.5)`) between the image and the text; this is practitioner guidance, not normative text. — [Acquia web governance guidance](https://docs.acquia.com/web-governance/text-top-image-gradient-or-backdrop-filter-should-have-minimum-contrast)

**Pointer targets**

- WCAG 2.2 SC 2.5.8 Target Size (Minimum), level AA: "The size of the target for pointer inputs is at least 24 by 24 CSS pixels", with spacing and inline exceptions. The guidance includes the case of a small button overlapping a large image link: it passes at 24x24 and fails at 16x16. — [W3C, Understanding SC 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

**Keyboard use of the grid**

- The ARIA grid pattern can group links or buttons so that "only one element in the entire grid is included in the tab sequence" and arrow keys move between cells; Home and End move within a row; the page says this helps most for long, dynamically loaded lists. Authors must write the focus-movement code themselves. — [W3C ARIA Authoring Practices, Grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)

**The full-screen detail view (modal dialog)**

- Expected behaviour: on open, focus moves inside the dialog; Tab and Shift+Tab cycle within it; Escape closes it; on close, focus returns to the element that opened it. The dialog needs `role="dialog"`, `aria-modal="true"` and an accessible name; content behind it must be inert; a visible close button in the tab order is strongly recommended. — [W3C ARIA Authoring Practices, Dialog (Modal) pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- The native `<dialog>` element opened with `showModal()` makes the rest of the page inert, provides a `::backdrop`, closes on Escape, focuses the first focusable element (or the one marked `autofocus`), and is implicitly `aria-modal="true"`. `closedby="any"` adds closing by clicking outside. Do not put `tabindex` on the `<dialog>`; do provide an explicit close button. It has been available across browsers since March 2022. — [MDN, the dialog element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)

**Motion**

- WCAG 2.2 SC 2.3.3 Animation from Interactions (level AAA): "Motion animation triggered by interaction can be disabled, unless the animation is essential." An element that moves into place or "changes size while appearing" counts as motion animation; changes of colour, blur or opacity that do not change perceived size, shape or position do not. The sufficient technique is C39, "Using the CSS prefers-reduced-motion query to prevent motion." — [W3C, Understanding SC 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
- Animation the page starts without a user action falls under SC 2.2.2 Pause, Stop, Hide. — [W3C, Understanding SC 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

**Rendering optimisations and assistive technology**

- Content skipped by `content-visibility: auto` stays in the accessibility tree and remains searchable. — [web.dev, content-visibility](https://web.dev/articles/content-visibility)

### Inferences

- Tile pattern that satisfies the decision tree with the least text: one link per tile containing the picture and the visible video or game title. The picture then gets `alt=""` because the title in the same link already names it; a screen reader hears the title once. If a tile shows the picture with no visible title, the alt must carry the title and source ("YouTube video: <title>").
- A YouTube thumbnail usually contains large text that is part of the picture. On the decision tree's logic that text matters only if it is not present otherwise; where the thumbnail's wording is the point of the idea (studying why a thumbnail works), a short description of the picture and its words belongs in the detail view as real text rather than in every tile's alt.
- A scrim (a dark gradient or solid band behind the caption) is the practical way to meet 4.5:1 over arbitrary thumbnails, since the worst-case region of a bright thumbnail is white. Putting the title below the picture instead of over it avoids the problem and also avoids drawing over a YouTube thumbnail, which matters if the Developer Policies' "must not be altered" wording applies (section 2).
- For 60 to 120 tiles, plain links in DOM order (one tab stop per tile) are the simplest correct choice and need no script; a full ARIA grid with arrow keys reduces tab stops but must be coded and tested. A middle path is plain links plus skip links or headings per idea so keyboard users can jump between groups. DOM order should match visual order so focus order follows reading order.
- Build the detail view on `<dialog>` with `showModal()`: it supplies the focus trap, Escape, inert background and modal semantics. Add an explicit close button of at least 24x24 CSS px placed so it does not overlap another target, give the dialog a name from its heading, and call `.focus()` on the originating tile when it closes if the browser does not restore focus by itself.
- Hover zooms on tiles and a scale-up transition into the detail view are size changes, so they count as motion animation; wrap them in `@media (prefers-reduced-motion: no-preference)` or replace them with a fade (opacity changes are not motion animation in WCAG's definition) when reduced motion is requested.
- Every tile also needs a visible focus indicator that shows against both dark and light thumbnails (for example a two-colour outline), since the picture is the tile's whole background.

### Gaps

- WCAG criteria for focus visibility and focus not being hidden (2.4.7, 2.4.11) and focus order (2.4.3) were not read first-hand in this research; the points above on focus order and focus indicators are standard practice stated without a fetched source.
- MDN's dialog page, as retrieved, did not state where focus goes when a dialog closes; browser behaviour should be checked.
- No source was found on screen-reader users' experience with very large image grids specifically.
- No guidance was found from YouTube on alt text for thumbnails; the API returns titles, not image descriptions.
