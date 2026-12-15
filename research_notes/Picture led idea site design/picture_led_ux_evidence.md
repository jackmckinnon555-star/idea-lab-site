# Picture-led, low-text browse and summary pages: UX evidence and interface patterns (compiled 2026-12-02)

Reading notes for the report writer:
- Every finding is paraphrased from the linked source. Dates are the source's publication date; "older" marks anything before 2018 (possibly still valid).
- "Via secondary" means the primary paper was not opened; the claim comes from a later paper or summary that cites it.
- "Vendor" or "opinion" marks commercial blogs and non-research commentary.
- Several official pages could not be read by the fetch tool (Material Design 3 site, Netflix Tech Blog). Those gaps are listed where they apply.

## 1. How people scan picture grids and cards versus lists

### Takeaway
Attention is front-loaded (top and left) on any layout, but a grid spreads attention across items far more evenly than a list, and people look at the pictures before (and often instead of) the labels. Grids and cards win for browsing visually distinguishable items; lists win when people compare text attributes or hunt for one known item, and pictures that carry no information are ignored.

### Cited Findings
- Netflix consumer research (done early 2014, published May 2016, older): artwork drew over 82% of members' focus while browsing, people spent about 1.8 seconds considering each title, and a member who is not engaged within about 90 seconds is likely to leave. — [Netflix, The Power of a Picture](https://about.netflix.com/en/news/the-power-of-a-picture)
- Peer-reviewed (Potter et al., 2014, older): viewers could detect the meaning of a picture shown for as little as 13 ms in a rapid sequence of 6 or 12 pictures. — [PubMed 24374558](https://pubmed.ncbi.nlm.nih.gov/24374558/)
- List versus grid, peer-reviewed eye tracking (Kammerer and Gerjets, ETRA 2010, 80 participants, older): with a list, most attention went to the top results; with a grid, nearly all results were attended about equally long, and users mixed row-wise and column-wise scanning rather than reading strictly line by line. — [abstract copy on SlideShare](https://es.slideshare.net/mrgaze/kammerer-how-the-interface-design-influences-users-spontaneous-trustworthiness-evaluations-of-web-search-results-comparing-a-list-and-a-grid-interface)
- Siu and Chaparro (2014, older): in a grid, the top-left quadrant was viewed most, but people showed little consensus about how results were ordered in the grid, unlike a list. — [Embry-Riddle publication record](https://portfolio.erau.edu/en/publications/first-look-examining-the-horizontal-grid-layout-using-eye-trackin/)
- Regular grids (Zhao et al., RecSys 2016, via secondary): gaze in a uniform grid recommender follows an F-shaped or golden-triangle pattern, strongest at top-left. Chierichetti et al. (2011, via secondary) add a weaker secondary hot zone at bottom-right. — [Kang et al. 2026](https://arxiv.org/html/2604.21019); [2025 arXiv summary](https://arxiv.org/html/2504.20792v1)
- Irregular image-search grids (Xie et al., 2017/2018, via secondary; sources disagree on the year): a middle-position bias, slower decay of attention down the page than in lists, and row skipping, instead of an F-shape. — [RecGaze benchmark paper](https://staff.fnwi.uva.nl/m.derijke/wp-content/papercite-data/pdf/de-leon-martinez-2025-benchmark.pdf); [Kang et al. 2026](https://arxiv.org/html/2604.21019)
- Rows of horizontally scrolling carousels, peer-reviewed eye tracking (Kang, de Rijke, Oosterhuis, SIGIR 2026; RecGaze data, 87 participants, 30 screens each, Netflix-style page of 10 genre rows): no global F-pattern. The first page of each row has two hot spots (top-left and top-right); people mostly swipe only in the row they end up clicking; and only 25.77% looked at the first row's title versus 90.82% who looked at its first item. Items were looked at before their row title roughly 80% of the time. — [Kang et al. 2026](https://arxiv.org/html/2604.21019)
- Earlier analysis of the same data (de Leon-Martinez et al., IUI 2026, first posted July 2025) calls itself the first extensive eye-tracking analysis of carousel browsing and recommends reordering item positions to account for behaviour after swiping. — [arXiv 2507.10135](https://arxiv.org/abs/2507.10135)
- NN/g eye tracking (2018; 120 participants, over 130,000 fixations, 1920x1080 screens): about 57% of viewing time is above the fold and 74% within the first two screenfuls (versus 80% above the fold in 2010). — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- NN/g eye tracking (Oct 2017, older): 80% of fixations fall on the left half of the screen on general web pages (up from 69% in 2010); the right side gets little attention unless given strong visual prominence. — [NN/g, Horizontal Attention Leans Left](https://www.nngroup.com/articles/horizontal-attention-leans-left/)
- NN/g on cards (Nov 2016, older): cards suit browsing more than searching and suit mixed content types; they are less scannable than lists because element positions are less predictable, poor for comparison, and take more space so fewer items fit on screen, which leans on short-term memory. For narrowly defined sets of similar items NN/g recommends image grids, and for highly similar text items a plain list. — [NN/g, Cards: UI-Component Definition](https://www.nngroup.com/articles/cards-component/)
- NN/g eye tracking on images (Oct 2010, older; last reviewed Aug 2026): users ignore decorative or stock images and study images that carry task-relevant information. On an Amazon category page only 18% of viewing time went to thumbnails (82% to text) because the thumbnails did not differentiate products, while bookcase thumbnails were studied closely. — [NN/g, Photos as Web Content](https://www.nngroup.com/articles/photos-as-web-content/)
- Baymard large-scale e-commerce testing: grid layouts suit visually driven products and list layouts suit spec-driven ones, because a grid leaves less room for item information. 23% of benchmarked sites wrongly use a grid for spec-driven products. — [Baymard, quick views article, Aug 2023](https://baymard.com/blog/ecommerce-quick-views); [Baymard guideline 2272 (title only, paywalled)](https://baymard.com/guidelines/2272-grid-layout-for-visually-driven-products)
- Peer-reviewed user study (Starke et al., 2022, N=150, recipes): grid and multi-row interfaces were rated easier to use than a single list, and higher ease of use lowered choice difficulty; no clear difference in choice overload between grid and multi-row. — [University of Bergen record](https://bora.uib.no/bora-xmlui/handle/11250/3040189)
- Jannach et al. (2021, via secondary): users of a multi-row carousel interface explored more slowly and for longer and perceived more diversity and novelty than users of a single ranked 2D list. — [arXiv 2507.10135 v1](https://arxiv.org/html/2507.10135v1)
- NN/g on image-heavy design (Sep 2014, older, opinion backed by examples): big images create emotional appeal but push other elements out of view; visual weight should follow goal priority. — [NN/g, Image-Focused Design](https://www.nngroup.com/articles/image-focused-design/)
- YouTube's own statement on density (Nov 2019): its desktop home redesign deliberately gave up information density to give thumbnails and titles more room. — [TechCrunch](https://techcrunch.com/2019/11/07/youtubes-homepage-redesign-focuses-on-usability-giving-you-control-over-recommendations)

### Inferences
- For readers who think in thumbnails, the thumbnail is information-carrying (like the bookcase photos), so a grid is the evidence-backed layout. The existing text-heavy page is the mismatch NN/g and Baymard describe: comparison-style text presented where people want to browse pictures.
- At about 1.8 seconds per tile, 24 tiles is roughly 43 seconds of scanning. A "take it in within a minute" target is plausible only if each tile needs no reading beyond a short title and one number. (Extrapolated from entertainment browsing; treat as a rough guide.)
- Section and row titles are skimmed past by most people, so a group must be recognisable from its tiles and position, not only from its heading.
- Put the most important group and tile at the top-left; expect the right edge and anything past two screenfuls to get little attention.

### Gaps
- No source was opened for the classic picture superiority effect in memory (for example Standing 1973, Paivio); only the Potter 2014 rapid-recognition result is confirmed here.
- No head-to-head eye-tracking study of a wrapped grid versus stacked carousels with the same items was found; the 2026 papers themselves say carousel eye-tracking evidence is scarce.
- The Zhao, Xie and Chierichetti findings are via secondary citation only.

## 2. How mature picture-led products build a tile and a detail view

### Takeaway
The dominant pattern is a clean picture tile with the title and one line of metadata below it, at most one or two small badges over the picture, a focus or hover state that enlarges the tile, and a detail view that grows out of the tile. Products that put text on the picture keep it very short and always add a scrim.

### Cited Findings
Netflix
- Artwork is the main decision input (82% of focus, 1.8 s per title; 2014 research, published 2016, older). Winning images show faces with complex emotion, recognisable or polarising characters, and no more than three people; ensemble images fail at small sizes; winners differ by region. — [Netflix, The Power of a Picture](https://about.netflix.com/en/news/the-power-of-a-picture)
- Netflix selects artwork per member with contextual bandits (2017 blog post, older; via secondary because the Tech Blog blocks automated reading). — [Reforge summary](https://www.reforge.com/blog/brief-netflix-artwork-personalization-through-multi-armed-bandit-testing); [QCon 2018 slides](https://qconsf.com/sf2018/system/files/presentation-slides/2018-11_-_qcon_artwork_personalization_talk.pdf)
- May 2025 TV redesign: decision information is moved up front on the title card, with short callouts such as "Emmy Award Winner" and "#1 in TV Shows"; Search and My List moved from the left side to the top. — [Netflix, new TV experience, 7 May 2025](https://about.netflix.com/en/news/unveiling-our-innovative-new-tv-experience)
- Tech-press descriptions of Netflix's TV redesign tests (2024 to 2025; via search summary, article-level attribution not confirmed): a focused tile expands in place and plays a teaser, with synopsis, year and genre appearing below after a longer dwell; neighbours shift aside. — [Android Central](https://www.androidcentral.com/streaming-tv/netflix-highlights-smart-tv-home-screen-changes); [MacRumors, Jun 2024](https://www.macrumors.com/2024/06/06/netflix-tv-app-redesign/)
- iPhone app (Jan 2023): a large billboard card at the top; tapping a card makes it grow into a full-screen information page. — [TechCrunch](https://techcrunch.com/2023/01/17/netflix-iphone-app-update-2023/amp/)
- Layout is stacked genre rows; one "Popular on Netflix" row held 70+ items and needed more than 23 swipes to reach the end. — [NN/g, Mobile Carousels, Aug 2018](https://www.nngroup.com/articles/mobile-carousels/)

YouTube
- Thumbnail is 16:9 (3840x2160 recommended as of late 2026, 640 px minimum width); vertical videos get an auto-generated 4:5 thumbnail on phone home feeds. — [YouTube Help, custom thumbnails](https://support.google.com/youtube/answer/72431?hl=en)
- YouTube's own tips: 90% of best-performing videos have custom thumbnails; thumbnails appear at different sizes on different devices; too many elements overwhelm; keep titles short with key words first because viewers may see only part; thumbnail and title should work as a pair. — [YouTube Help, thumbnail and title tips](https://support.google.com/youtube/answer/12340300?hl=en)
- Nov 2019 desktop redesign: larger thumbnails, longer titles, channel icon below each video, fewer videos per row, some topic shelves removed, add-to-queue button on the thumbnail. — [TechCrunch](https://techcrunch.com/2019/11/07/youtubes-homepage-redesign-focuses-on-usability-giving-you-control-over-recommendations)
- Sept 2026: YouTube's head of growth and discovery said the fewer-and-larger-thumbnails home layout raised long-form engagement and that too much choice can stop people choosing at all; no numbers were shared. — [Search Engine Journal, 2 Sep 2026](https://www.searchenginejournal.com/youtube-thumbnails-long-form-engagement/588102/)
- Counter-signal: users have complained when the grid drops to two or three videos per row on desktop (2019, 2023, 2025). — [Tubefilter 2019](https://www.tubefilter.com/2019/08/14/youtube-testing-mega-sized-thumbnails/); [PiunikaWeb 2023](https://piunikaweb.com/2023/02/10/youtube-three-videos-per-row-issue-troubles-users/); [Android Authority 2025](https://androidauthority.com/youtube-large-thumbnails-3545453)

Apple TV (tvOS) and Google TV (Android TV)
- Apple: lean on the focus system to highlight and enlarge the item under focus; use edge-to-edge artwork that stays legible from across the room. — [Apple HIG, Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos)
- Google: card variants are standard and classic (image with a text block below), compact (text over the image) and wide (text beside the image). 16:9 is the most common ratio, 1:1 for people and logos, 2:3 to break up a grid and add emphasis. The text block should be as wide as the image; descriptions on wide cards should be only a few words; compact cards must always have a semi-transparent black gradient scrim and short text. — [Android TV design, Cards](https://developer.android.com/design/ui/tv/guides/components/cards)

Pinterest
- Pins are 2:3 (1000x1500); text overlay should be concise so it reads on phones; avoid the lower-right corner because product icons cover it. — [Pinterest creative best practices](https://business.pinterest.com/creative-best-practices); [UK edition](https://business.pinterest.com/en-gb/creative-best-practices)

Airbnb (third-party breakdowns, not official)
- Photo-first card: fixed-ratio image (reported as 20:19) with a swipeable carousel, one floating badge top-left, a heart top-right, and four to five lines of metadata below the picture. — [design breakdown](https://blakecrosley.com/guides/design/airbnb); [Baymard example page](https://baymard.com/ecommerce-design-examples/37-product-list-category/19297-airbnb)

Apple App Store "Today"
- Developer write-ups describe a large card that shrinks slightly on press and then expands into a full-screen story as one continuous shared-element transition. No Apple guideline page for this was found. — [Motion.dev recreation](https://motion.dev/examples/js-app-store); [community tutorial](https://vp0.com/blogs/app-store-today-tab-daily-card-expansion-ui)

Behance
- Cover shown at 202x158 px (about 1.28:1), uploaded at 808x632 or larger; project information appears on hover over the cover. — [Behance Help, cover images (2020)](https://help.behance.net/hc/en-us/articles/204483484-Guide-Project-Cover-Image); [Adobe blog, Jan 2019](https://blog.adobe.com/en/publish/2019/01/15/new-year-new-look)

Hover and tap behaviour (evidence)
- Baymard testing (Nov 2024): revealing extra images on hover helps people decide without leaving the list, but the availability must be signalled; on touch devices indicators must be visible by default; nothing happening on hover frustrates. — [Baymard, hover information](https://baymard.com/blog/secondary-hover-information)
- Baymard testing (Aug 2023): quick-view overlays helped for visually driven items (the larger image was often enough to decide) and hurt for spec-heavy items. — [Baymard, quick views](https://baymard.com/blog/ecommerce-quick-views)

### Inferences
- A tile of 16:9 picture, title below (one or two lines), and one metadata line matches YouTube, Google TV standard cards and Airbnb. Text over the picture is the exception pattern (Google TV compact, Pinterest) and comes with strict brevity and a scrim.
- Netflix's 2025 callouts are the closest precedent for a single short badge that explains why a tile matters.
- The detail view in these products is a continuation of the tile (expand in place, or grow to a full-screen page), not an unrelated page. That supports opening a tile into an overlay or sheet that starts with the same picture, with a clear link onward to the full analysis.
- YouTube's history shows both edges: fewer, larger tiles raise engagement, but fewer than about three per row on a desktop draws complaints.

### Gaps
- Disney+, Spotify and Dribbble: no official or research source on tile ratio, text lines or hover behaviour was found in this pass.
- Netflix Tech Blog posts on artwork A/B testing (2016) and personalisation (2017) returned HTTP 403; uplift numbers are not confirmed.
- Exact Netflix web hover-card and detail-modal specifications, and YouTube's hover inline-preview behaviour and duration-badge placement, are observable in the products but not sourced here.
- Airbnb figures are from unofficial reconstructions.

## 3. Text over pictures: legibility, and conflict with pictures that already contain text

### Takeaway
Text on a picture needs a darkening layer designed for the worst-case image and must still meet 4.5:1 contrast (3:1 for large text); the safest option is to place text below the picture. When the picture already carries large text, as YouTube thumbnails do, added overlays compete with it, so keep overlays to a small corner badge.

### Cited Findings
- WCAG 2.2 SC 1.4.3: text and images of text need at least 4.5:1 contrast, or 3:1 for large text (18 pt, or 14 pt bold; about 24 px and 18.5 px). A background image that leaves too little contrast is a documented failure (F83). A wide outline acts as a halo and counts as the background. The page gives no method for sampling a photographic background and does not address gradients or text shadows. — [W3C, Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)
- NN/g (Oct 2015, older; last reviewed Jan 2026): techniques that work are a semi-transparent dark gradient or overlay, a blur behind the text, a floor-fade gradient or solid panel at the bottom edge, and raising the opacity of a text box (one retailer went from 30% to 50% black to pass over light photos). Design for the worst-case image; text shadows and outlines are secondary aids; light or faded photos do not suit white text. — [NN/g, Text Over Images](https://www.nngroup.com/articles/text-over-images/)
- Google TV guidance: text-over-image cards must always use a semi-transparent black gradient scrim, and their titles and subtitles must be brief. — [Android TV design, Cards](https://developer.android.com/design/ui/tv/guides/components/cards)
- Pinterest reserves the lower-right corner of the picture for its own interface icons and tells creators to keep picture text out of it. — [Pinterest creative best practices, UK](https://business.pinterest.com/en-gb/creative-best-practices)
- YouTube encourages creators to overlay descriptive text and branding on thumbnails. — [YouTube Help, thumbnail and title tips](https://support.google.com/youtube/answer/12340300?hl=en)
- Vendor analysis (vidIQ, commercial, not peer-reviewed): among thumbnails with overlay text the median is five words. — [vidIQ](https://vidiq.com/blog/post/youtube-thumbnail-tips/)
- Netflix: complex images fail at small sizes (more than three people performed much worse). — [Netflix, The Power of a Picture](https://about.netflix.com/en/news/the-power-of-a-picture)
- Baymard: text baked into images often becomes illegible on phones; keep text as real HTML. — [Baymard, carousel requirements, 2019, updated Apr 2025](https://baymard.com/blog/homepage-carousel)
- Apple HIG: minimum contrast table follows WCAG AA (4.5:1 up to 17 pt; 3:1 for 18 pt and for bold). — [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)

### Inferences
- A YouTube thumbnail is designed as a finished composition with its own large text. A title laid over it both hides that text and fails the worst-case contrast test. Title-below is the lower-risk choice for these pictures, and it is what YouTube itself does.
- If one thing must sit on the picture (the leading number or a status), treat it like a platform badge: a small solid or near-opaque chip in one fixed corner, the same corner on every tile, away from where thumbnail text usually sits. This follows Pinterest's reserved-corner rule and NN/g's higher-opacity text box.
- Where a hero tile uses overlay text, use a bottom floor-fade gradient plus large text, and test it against the lightest thumbnail in the set.

### Gaps
- No controlled study was found on overlay text competing with text already inside the picture; the recommendation is inference from platform practice.
- No authoritative numeric scrim opacity (only NN/g's 30%-to-50% example).
- Material Design 3's own guidance on text over media could not be read (site is script-rendered).

## 4. Progressive disclosure, summary design, and how to reveal the detail

### Takeaway
Show only what most readers need on the first layer, keep disclosure to two levels, and make the way to the next level obvious. For a short look at one picture-led item, an overlay or sheet that keeps the grid in place is supported; long or complex content belongs on a real page, which fits "full analysis one click away". Step-through, one-item-per-screen viewing has a steep access cost beyond a handful of items, so it should be an added mode, not the only view.

### Cited Findings
- Nielsen (Dec 2006, older): progressive disclosure improves learnability, efficiency and error rate. The two requirements are the right split between first and second layer and an obvious way to progress. Designs with more than two disclosure levels usually have poor usability. — [NN/g, Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/)
- Apple HIG (updated Sep 2026): use progressive disclosure to keep layouts clean, because too much content and too many choices make information harder to find; scrollable sections suit media-focused apps. — [Apple HIG, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Google TV guidance: complicated content lowers engagement; make screens scannable and uncluttered and present only essential information. — [Android TV design, Layouts](https://developer.android.com/design/ui/tv/guides/styles/layouts)
- NN/g on modals (Apr 2017, older): modals interrupt, hide context and add interaction cost; they suit short, user-initiated, critical steps, and long processes may justify a full page. — [NN/g, Modal and Nonmodal Dialogs](https://www.nngroup.com/articles/modal-nonmodal-dialog/)
- Baymard (Aug 2023): quick-view overlays work for visually driven items and add friction for detail-heavy ones, where people still need the full page; they are often a workaround for a weak list; users must return to the same place in the list after visiting a detail page. — [Baymard, quick views](https://baymard.com/blog/ecommerce-quick-views)
- NN/g on bottom sheets (Jun 2023): a sheet keeps context and avoids reorientation; use it for brief content; do not use it for lengthy content or as a replacement for page-to-page flows; never stack sheets; support Back and show a visible Close button. — [NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- Apple HIG (updated Mar 2026): a sheet is for a scoped task tied to the current context; a medium (half-height) detent allows progressive disclosure; show one sheet at a time; for complex or prolonged flows use a full-screen view or a new window. — [Apple HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- GOV.UK Design System: accordions hide content and not everyone notices them; do not use them for content all users need; test the content without one first; alternatives are shorter content, headings on one page, anchor links, tabs, or the smaller Details component; never nest these components. — [GOV.UK Design System, Accordion](https://design-system.service.gov.uk/components/accordion/)
- Carbon (IBM): an expandable tile hides and reveals a larger amount of content; a clickable tile is one single click target and may not contain separate inner actions; tiles sit on the page plane, and secondary information in a raised layer belongs in a modal or popover; do not mix tile variants in one group. — [Carbon, Tile usage](https://carbondesignsystem.com/components/tile/usage/)
- Material Design 3 (via Android developer docs): three card styles, elevated, filled and outlined, each holding one coherent piece of content. — [Android Developers, Card](https://developer.android.com/develop/ui/compose/components/card)
- Step-through formats: on mobile, most people stop after 3 to 4 carousel pages, and a long set should be a list with direct access to any item. — [NN/g, Mobile Carousels, Aug 2018](https://www.nngroup.com/articles/mobile-carousels/)
- Most users never see all slides of a carousel; the first slide gets far more exposure than the rest. — [Baymard, carousel requirements, 2019, updated Apr 2025](https://baymard.com/blog/homepage-carousel)
- Microsoft Research (mobile web search; year not confirmed here): users with paged results were more likely to find relevant items, especially ones below the fold, and were faster to click than users who scrolled. — [Microsoft Research](https://www.microsoft.com/en-us/research/?p=434346)
- Penn State study (via search summary): a 3-D carousel looked attractive but was ineffective for encoding information. — [Penn State news](https://www.psu.edu/news/research/story/certain-interactive-tools-click-web-users)

### Inferences
- A two-level model fits both Nielsen's limit and the brief: level 1 is the tile (picture, title, one number); level 2 is a short overlay or sheet (larger picture, two or three key facts, a prominent link to the full analysis). The existing site is the destination, not a third in-page layer.
- Keep the overlay short. Baymard and NN/g both say that once content is long, an overlay becomes friction and a page is better.
- With 24 items, a pure slideshow needs 23 steps to reach the last one, far beyond the 3 to 4 steps people tolerate. A grid with direct access should be the default; step-through works when a presenter drives it, or within one group of 4 to 8.
- One click target per tile (Carbon) argues against separate small buttons on tiles.

### Gaps
- No study was found that compares story-style one-per-screen presentation with a grid for the same content.
- No controlled comparison of modal versus in-place expansion versus separate page for picture-led summaries was found; guidance is from NN/g, Baymard and design systems.
- Atlassian Design System guidance on cards or summaries was not found. Material Design 3's own card guideline page could not be read.
- GOV.UK summary-list and summary-card pages were not reviewed.

## 5. Showing one leading number on a tile

### Takeaway
Guidance converges on one large value with a short, smaller label, set at the same size on every tile, with at most one piece of context (a comparison or trend). Glance-reading research favours bigger, regular-width type over compact styling.

### Cited Findings
- Maersk Design System: use a large font for the value and a short, small title; when several big numbers appear together give them the same font size; abbreviate values. — [Maersk, Big number chart](https://designsystem.maersk.com/guidelines/data-visualisation/chart-types/big-number-chart/index.html)
- Google Looker: single-value tiles on one dashboard default to a shared font size for consistency, sized so that about 8 to 10 value characters fit. — [Looker docs](https://docs.cloud.google.com/looker/docs/kpi-single-value-options?hl=en)
- Dynatrace: a single-value tile may optionally add an icon, label, trend and sparkline. — [Dynatrace docs](https://docs.dynatrace.com/docs/get-started/dynatrace-ui/interact-visualizations/single-value)
- Vendor guidance (Tabular Editor, opinion): a number alone says how big; a comparison to a target says how good; a full card is a concise label, headline number, target, colour-coded gap and sparkline. — [Tabular Editor blog](https://tabulareditor.com/blog/kpi-card-best-practices-dashboard-design)
- Vendor guidance (opinion; via search summary): a dashboard that takes minutes to decode has failed, and one test is whether a viewer can answer their top question within about five seconds. — [insightsoftware](https://insightsoftware.com/?p=360201)
- Google TV typography: the largest display styles are reserved for short, important text or numerals. — [Android TV design, Typography](https://developer.android.com/design/ui/tv/guides/styles/typography)
- Glance reading (MIT AgeLab, Sawyer et al., 2017, reported by NN/g Nov 2017, older; single isolated words only): larger text was read faster; condensed type needed 11.2% more time than regular width; lowercase needed 26% more time than uppercase; 4 mm lowercase performed like 3 mm uppercase. NN/g cautions against all-caps for longer passages. — [NN/g, Glanceable Fonts](https://www.nngroup.com/articles/glanceable-fonts/)
- Glance reading and polarity (Dobres et al., 2017, reported by NN/g 2020): in simulated daylight polarity made no significant difference; at night light backgrounds did better and small text on dark was much harder. — [NN/g, Dark Mode vs. Light Mode](https://www.nngroup.com/articles/dark-mode/)
- NN/g on cards: when users compare one attribute across items, an inconsistent position for that attribute makes scanning harder. — [NN/g, Cards](https://www.nngroup.com/articles/cards-component/)
- Netflix 2025 callouts are short ranked or award labels such as "#1 in TV Shows". — [Netflix, 7 May 2025](https://about.netflix.com/en/news/unveiling-our-innovative-new-tv-experience)

### Inferences
- One number per tile, in the same place and size on every tile, lets people sweep the grid and compare. Several chips recreate the dense-statistics problem and break position consistency.
- Label of one to three words, smaller than the value. If the number needs judging, add one comparison cue (for example a multiple of normal, or an up or down mark), not more metrics.
- Abbreviate values (2.4M, 3.1x) and keep them within about 8 characters.
- A short uppercase label is acceptable (single-word glance advantage); the title should stay mixed case.

### Gaps
- No peer-reviewed study was found comparing one big figure against several chips on a card. The single-figure advice is design-system and vendor consensus.
- No authoritative ratio of value size to label size was found.
- Stephen Few's and Tableau's primary guidance was not opened.

## 6. Group structure for a small catalogue (20 to 40 items in 4 or 5 groups)

### Takeaway
For a set this small, show everything in static, wrapped grids under clear group headings, with one featured item at the top. Carousels hide items (people rarely go past 3 to 4 steps and mostly swipe only in the row they finally choose). About 3 to 4 tiles per row on a laptop keeps 16:9 thumbnails readable; platform tables give matching proportions for big screens.

### Cited Findings
Carousels versus static sections
- NN/g (Sep 2013, older; last reviewed Aug 2026): people often miss carousel content beyond the first frame; use five or fewer frames; a static hero can work better; let the next frame peek at the edge; dots are weak cues. — [NN/g, Carousel Usability](https://www.nngroup.com/articles/designing-effective-carousels/)
- Baymard (2019, updated Apr 2025): 33% of top e-commerce desktop sites have a home carousel and 46% of carousel implementations have usability problems; static content sections are a better trade-off for most sites and equally effective, especially on mobile; nothing vital should be reachable only through a carousel. — [Baymard, carousel requirements](https://baymard.com/blog/homepage-carousel)
- NN/g (Aug 2018): users stop after 3 to 4 carousel pages; the first item signals what the rest of the row holds, so a weak first item means the row is skipped; for many items use a list with direct access. — [NN/g, Mobile Carousels](https://www.nngroup.com/articles/mobile-carousels/)
- Kang et al. (SIGIR 2026): horizontal browsing happens mostly in the row that receives the final click; row titles are rarely read before items. — [arXiv 2604.21019](https://arxiv.org/html/2604.21019)
- W3C carousel pattern: auto-rotation must have a stop control, stop when keyboard focus enters and pause on hover. — [WAI-ARIA APG, Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
- YouTube removed some topic shelves from its desktop home in 2019 in favour of a plain grid with larger tiles. — [TechCrunch](https://techcrunch.com/2019/11/07/youtubes-homepage-redesign-focuses-on-usability-giving-you-control-over-recommendations)
- Counter-evidence for rows: multi-row interfaces were rated as easy to use as grids and easier than a single list (Starke et al. 2022), and gave more perceived diversity (Jannach et al. 2021, via secondary). — [University of Bergen record](https://bora.uib.no/bora-xmlui/handle/11250/3040189); [arXiv 2507.10135 v1](https://arxiv.org/html/2507.10135v1)

Hero, headers and navigation
- Netflix iPhone home opens with one large billboard card above the rows. — [TechCrunch, Jan 2023](https://techcrunch.com/2023/01/17/netflix-iphone-app-update-2023/amp/)
- NN/g (2018): use headings consistently so people can spot new sections; avoid "false floors" that suggest the page has ended. — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)
- Apple HIG: give titled rows extra vertical spacing; keep spacing consistent or the layout stops reading as a grid; keep partially hidden items symmetrical. — [Apple HIG, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- NN/g on sticky headers (Apr 2021): keep them small and opaque, avoid animation, and justify the space they take. — [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/)
- NN/g on in-page links (Oct 2023; qualitative, 11 participants): most people know jump links, use them to skip ahead and to get an outline; label them ("On this page") so they are not mistaken for links to other pages; they suit long pages and add clutter on short ones. — [NN/g, In-Page Links](https://www.nngroup.com/articles/in-page-links-content-navigation/)
- GOV.UK lists headings on one page plus anchor links as the alternative to hiding sections. — [GOV.UK Design System, Accordion](https://design-system.service.gov.uk/components/accordion/)

Columns and tile widths
- Apple tvOS grids on a 1920-point-wide screen: 2 columns at 860 pt, 3 at 560 pt, 4 at 410 pt, 5 at 320 pt, 6 at 260 pt per item; 40 pt horizontal spacing; at least 100 pt vertical spacing. — [Apple HIG, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Google TV on a 960-dp-wide screen: card widths of 844 dp (1 across), 412 (2), 268 (3), 196 (4), 124 (5), with 20 dp spacing and 16:9 as the default ratio. — [Android TV design, Cards](https://developer.android.com/design/ui/tv/guides/components/cards)
- Material window size classes: compact under 600 dp (99.96% of phones in portrait), medium 600 to 839, expanded 840 to 1199, large 1200 to 1599, extra-large 1600 and up. — [Android Developers, window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/use-window-size-classes)
- Carbon: tile groups come in standard (equal size), vertical masonry and horizontal masonry layouts; keep one variant per group. — [Carbon, Tile usage](https://carbondesignsystem.com/components/tile/usage/)
- YouTube: fewer, larger tiles helped engagement, yet two or three per row on desktop drew complaints. — [Search Engine Journal, Sep 2026](https://www.searchenginejournal.com/youtube-thumbnails-long-form-engagement/588102/); [Android Authority 2025](https://androidauthority.com/youtube-large-thumbnails-3545453)

### Inferences
- With 4 to 8 items per group, a wrapped grid shows every item with no hidden content, which removes the main carousel failure. The diversity benefit of rows is kept by the group headings.
- Each group's first tile should be its strongest, since first items decide whether a group is read.
- One hero tile (the week's top pick) at top-left, then groups in priority order, fits the top-left and above-the-fold attention data.
- Arithmetic for 16:9 tiles (assuming 32 px page margins and 20 px gutters): at a 1366 px laptop width, 3 columns gives about 420 px tiles (236 px tall), 4 gives about 310 px (175 px tall), 5 gives about 244 px. At 1920 px, 4 columns gives about 449 px, 5 about 355 px, 6 about 293 px.
- Platform ratios for distance viewing put a tile at about 20 to 29% of screen width (3 to 4 across). A reasonable floor for a YouTube thumbnail with text is about 300 px wide on a laptop, so 4 columns at laptop widths, 4 to 5 at 1920 px, and 3 when thumbnail text must be read. This floor is an inference, not a measured threshold.
- Sticky group navigation is low-risk with 4 or 5 groups if it stays one thin opaque bar; a page of 24 to 40 tiles is long enough for jump links to help on phones, less so on a laptop where it is two or three screenfuls.

### Gaps
- No measured minimum width at which text inside a 16:9 thumbnail stays readable was found; YouTube publishes upload sizes, not display-size guidance.
- No study was found on hero-plus-grid versus a uniform grid for small sets.
- Baymard's products-per-row research is paywalled.

## 7. Dark versus light canvas for image-led pages

### Takeaway
For reading small text, light backgrounds perform better for people with normal vision; for pictures, colour-appearance research suggests saturated colours look duller against brighter surrounds, while a dark surround lowers perceived image contrast. No study was found that directly tests whether photos look better or are preferred on a dark interface, so a dark canvas is a convention with indirect support, and it works only if the text on it is large.

### Cited Findings
- NN/g review (Feb 2020): light mode gave better visual acuity and proofreading performance in young and older adults (Piepenbrock et al. 2013), and the advantage grew as font size shrank; participants did not notice the difference themselves and stated no preference. — [NN/g, Dark Mode vs. Light Mode](https://www.nngroup.com/articles/dark-mode/)
- Same review: for glance reading (Dobres et al. 2017) polarity did not matter in simulated daylight, but at night light mode was better and small text on dark was much harder; some low-vision users (for example with cataracts) read better in dark mode; NN/g recommends not making dark the only option. — [NN/g, Dark Mode vs. Light Mode](https://www.nngroup.com/articles/dark-mode/)
- SMPTE study (2023 conference, 2024 journal): highly saturated colours tend to look dull or muted when shown against higher-luminance backgrounds. — [SMPTE Motion Imaging Journal](https://journal.smpte.org/periodicals/SMPTE%20Motion%20Imaging%20Journal/133/5/16/)
- Colour-appearance research on surround (Bartleson and Breneman's classic result, and later tests by Liu and Fairchild and by Daniels, Giorgianni and Fairchild; all older): a dark surround lowers the perceived contrast of a picture compared with an average or light surround. The classic compensation ratios are 1.0 : 1.25 : 1.5 for average, dim and dark; later experiments found smaller effects (about 1.0 : 1.10 : 1.14, or 1.00 : 1.16 light versus dark) and a strong dependence on image content. — [Liu and Fairchild, Color Imaging Conference](https://library.imaging.org/cic/articles/15/1/art00013); [Daniels et al., Color Imaging Conference](https://library.imaging.org/cic/articles/5/1/art00003)
- Preference signals (weak evidence): a student survey preprint (2024) found 79.7% preferred dark mode on phones; an IEEE Access study (2021) found dark mode reduced measured visual fatigue for night reading while participants subjectively preferred light mode; a 2025 systematic review of 25 papers found light better for readability and bright conditions and dark more comfortable in low light. — [arXiv 2409.10895](https://arxiv.org/pdf/2409.10895); [IEEE Access record](https://doaj.org/article/d2ef97066b39470bb4cb2ab991b0e401); [systematic review record](https://doaj.org/article/449f4dd4e9e14e5584f777600e5320f0)
- Apple describes the intended tvOS experience as rich and cinematic with edge-to-edge artwork, and asks designers to check contrast in both light and dark appearances. — [Apple HIG, Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos); [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)

### Inferences
- A dark canvas plausibly makes bright, saturated thumbnails look more vivid (bright surrounds mute saturated colour), at the cost of slightly lower perceived contrast inside each picture. This is an inference from colour science, not a tested interface result.
- Dark is the weaker choice for small text. A picture-led page with little text, set large, avoids most of that penalty; any dense text (the full analysis) is better on a light page.
- Preference depends on ambient light. Offering both, or following the system setting, is the choice best supported by the evidence.

### Gaps
- No study directly measures image vividness, preference or "pop" for photos on dark versus light interface backgrounds.
- No sourced evidence on how dark interfaces hold up on projectors or TVs in bright meeting rooms.
- The widely repeated explanation that streaming services use dark interfaces for a cinema feel is convention; no research source was found.
- Attribution of one further surround study (Kane and Bertalmio, on lightness perception against dark versus light backgrounds) could not be confirmed to a specific page.

## 8. Meeting or "present" modes and readability on a shared screen

### Takeaway
Treat a shared screen like a TV interface: fewer and larger elements, text near 2 to 3% of screen height, generous margins, and next and previous controls that work from the keyboard and stay under the user's control. No research on meeting-room dashboards specifically was found; the guidance below comes from TV platform rules, legibility standards and the W3C carousel pattern.

### Cited Findings
- Apple tvOS: people sit 8 feet or more from the screen; default text size 29 pt and minimum 23 pt on a 1920x1080-point canvas; default control size 66x66 pt (minimum 56x56); keep primary content 60 pt from top and bottom and 80 pt from the sides. — [Apple HIG, Designing for tvOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-tvos); [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility); [Apple HIG, Layout](https://developer.apple.com/design/human-interface-guidelines/layout)
- Google TV: design on a 960x540 dp canvas with about 5% edge margins (though most modern TVs no longer overscan); 12-column grid; prefer larger type and legible, non-decorative fonts with adequate stroke width because thin strokes are not recognised at a glance; avoid many panels. — [Android TV design, Layouts](https://developer.android.com/design/ui/tv/guides/styles/layouts); [Android TV design, Typography](https://developer.android.com/design/ui/tv/guides/styles/typography)
- A control-room interface style guide (Fermilab, Dec 2023; figures via search summary of the PDF, not read in full) sets a minimum character height of 16 minutes of arc and notes that this means roughly 39-point text at 10 feet on a 1920x1080 monitor. — [arXiv 2312.12579](https://arxiv.org/pdf/2312.12579)
- Glance legibility: bigger and regular-width type is read faster (MIT AgeLab 2017, older). — [NN/g, Glanceable Fonts](https://www.nngroup.com/articles/glanceable-fonts/)
- W3C carousel pattern: provide next and previous controls (and optional slide pickers); if slides advance automatically there must be a stop control, rotation must stop when keyboard focus enters and pause on hover; activating next or previous should not move focus so the control can be pressed repeatedly. — [WAI-ARIA APG, Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)
- NN/g: avoid auto-advance on small screens; where used on desktop allow about 3 words per second of reading time; show the position in the sequence. — [NN/g, Carousel Usability, 2013, older](https://www.nngroup.com/articles/designing-effective-carousels/)
- Apple HIG: honour Reduce Motion by replacing sliding and zooming transitions with fades, and avoid views that dismiss on a timer. — [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)

### Inferences
- A present mode can reuse TV proportions: 3 to 4 tiles across, or one item per screen with the picture filling most of it, and text no smaller than about 2.1% of screen height (23/1080) and normally about 2.7% (29/1080).
- Worked check using the 16-arc-minute minimum: at 3 m viewing distance the minimum character height is about 14 mm, roughly 22 px of capital height on a 55-inch 1080p display, or a font size near 30 px. This agrees with Apple's 29 pt default.
- Controls for a presenter: left and right arrow keys (and space) to step, Escape to return to the grid, visible position ("7 of 24"), no auto-advance by default, fade transitions. The key choices follow slideshow convention; no source prescribes them.
- Stepping through all 24 items suits a presenter-led meeting, where the audience does not pay the navigation cost, even though it is too slow for solo browsing.

### Gaps
- No research on readability of web dashboards over video-call screen sharing (compression, small shared windows) was found.
- A common human-factors target of 20 to 22 minutes of arc for comfortable reading, and an aviation rule of character height equal to 1/200 of viewing distance, appeared in search summaries but could not be tied to a specific page, so they are not cited as findings.
- Google's Material blog post on text size and visual acuity (Mar 2021) could not be read.
- WCAG 2.2.2 (Pause, Stop, Hide) and 2.1.1 (Keyboard) apply to auto-advancing and keyboard operation but were not re-read in this pass.

## 9. Phone behaviour

### Takeaway
On a phone, a single column of full-width 16:9 tiles keeps thumbnails with text readable; two columns shrink them to roughly 170 px wide, which suits only pictures without text. Make the whole tile the tap target, open detail in a short sheet with a visible Close button (or a full page for anything long), and treat swipe-between-items as an extra, never the only way to move.

### Cited Findings
- NN/g (Dec 2015, older): when list content is mainly visual, give images priority with large thumbnails or a grid depending on how much text must show; thumbnails that are too small become unrecognisable and should be removed or enlarged; oversized ones squeeze the text. — [NN/g, Mobile List Thumbnails](https://www.nngroup.com/articles/mobile-list-thumbnail/)
- YouTube tells creators that thumbnails appear at different sizes on different devices, and Pinterest says to keep picture text concise so it reads on phones. — [YouTube Help, tips](https://support.google.com/youtube/answer/12340300?hl=en); [Pinterest creative best practices](https://business.pinterest.com/creative-best-practices)
- Tap targets: Apple's default control size is 44x44 pt (minimum 28x28), with about 12 pt of padding around bezelled elements and 24 pt around others; NN/g advises at least 1 cm x 1 cm. — [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility); [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/)
- Carbon: a clickable tile is one target with no separate inner actions; NN/g: making the whole card clickable gives a large target for touch and mouse. — [Carbon, Tile usage](https://carbondesignsystem.com/components/tile/usage/); [NN/g, Cards](https://www.nngroup.com/articles/cards-component/)
- Bottom sheets (NN/g, Jun 2023): good for brief detail while keeping context; bad for long content and for replacing page flows; the claim that they improve reachability is largely incorrect; include a Close button, support Back, never stack. — [NN/g, Bottom Sheets](https://www.nngroup.com/articles/bottom-sheet/)
- Apple (updated Mar 2026): support a half-height detent for progressive disclosure, a grabber and swipe-down to dismiss; use a full-screen view for complex or long content. — [Apple HIG, Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets)
- Netflix's phone app grows the tapped card into a full-screen information page. — [TechCrunch, Jan 2023](https://techcrunch.com/2023/01/17/netflix-iphone-app-update-2023/amp/)
- Swipe (NN/g, Aug 2018): horizontal swipes can collide with the system edge-swipe for Back; leave a side gutter and offer arrows as a tap alternative; a half-visible next item is a strong cue and dots are weak; people stop after 3 to 4 pages. — [NN/g, Mobile Carousels](https://www.nngroup.com/articles/mobile-carousels/)
- Baymard (2019, updated Apr 2025; Nov 2024): on phones avoid auto-rotation, support swipe plus buttons, keep text as HTML, load within about a second; touch has no hover, so any extra content must have indicators visible by default. — [Baymard, carousel requirements](https://baymard.com/blog/homepage-carousel); [Baymard, hover information](https://baymard.com/blog/secondary-hover-information)
- Apple: offer a button alternative to any gesture (for example a Close button as well as swipe to dismiss). — [Apple HIG, Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- Sticky headers on phones should stay small; a header that reappears on upward scroll should animate in about 300 to 400 ms. — [NN/g, Sticky Headers](https://www.nngroup.com/articles/sticky-headers/)
- Page length: 74% of viewing time falls in the first two screenfuls (desktop data, 2018). — [NN/g, Scrolling and Attention](https://www.nngroup.com/articles/scrolling-and-attention/)

### Inferences
- Arithmetic on a 390 px wide phone (16 px margins, 12 px gutter): one column gives a tile about 358 px wide (201 px tall); two columns give about 173 px wide (97 px tall). Text inside a YouTube thumbnail is unlikely to survive at 173 px, so single column is the safer default; two columns only for a compact overview.
- A single column of 24 tiles at about 280 px per tile (picture plus two text lines) is about 17 phone screens tall. Group jump links and a strong first tile per group matter more on the phone than on the laptop.
- Detail on phone: a sheet that opens at half or full height with the picture, two or three facts and a button to the full analysis; Close button and Back both dismiss it; the grid stays where it was.
- Swipe left and right between items inside the sheet is reasonable with visible previous and next buttons and a side gutter, never as the only way to move.

### Gaps
- No free Baymard or NN/g study directly comparing one versus two columns for 16:9 tiles on phones was found (Baymard's list-layout research is paywalled).
- WCAG 2.2 target-size criteria (2.5.8, 24x24 CSS px minimum at AA; 2.5.5, 44x44 at AAA) and content-on-hover (1.4.13) were not re-read in this pass; cite from the standard directly before relying on them.
- Material Design 3's bottom-sheet and carousel guidance could not be read.
