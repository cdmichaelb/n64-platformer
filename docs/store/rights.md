# Kitewake content and rights review

The repository shows how assets were produced. The publisher still needs to verify ownership, commercial permissions and credits before submission. Keep dated agreements and account receipts in the publisher’s private records.

## Content Survey draft

**Pre-generated AI content** — Yes. The following public wording covers the two documented audio uses.

> Pip and Gale’s voices were generated during development with Microsoft VibeVoice using earlier synthetic Kokoro recordings as voice references. We also used Sound to generate the short musical jingles that play when you finish a course. The game plays these recordings from local files.

**Live-generated AI content** — None identified in the current game. The dialogue system selects recorded lines. The game synthesizes some music using scripted Web Audio instruments. Neither operation calls an AI service.

Before using this draft, check the production history for AI assistance with scripts, stories, translations, art, effects, music and other player-facing content. Add each confirmed use. Review the final build and finish the general and mature-content questions separately. Include unlockable material, postgame cheats and both endings. Review storms, flashing effects, the haunted island, hazards, falls and cartoon impacts in context.

## Evidence to retain

| Material | Evidence in this project | Outstanding check |
| --- | --- | --- |
| Title, script and character designs | [Credits](../../game/ending.js) name cdmichaelb. [Pip](../../game/hero.js), [wardrobe](../../game/hero-clothes.js) and [world art](../../game/scenery.js) use project geometry. | Confirm the publishing name, rights to the title, assets and writing, and any contributor permissions. Review the credited name before copying it to Steam. |
| Dialogue | [Audio notes](../audio.md#regenerating-the-voice) identify the Microsoft VibeVoice-1.5B weights, community inference code, Qwen tokenizer and original Kokoro voice styles. [Voice references](../../tools/voice-references) and [recording tool](../../tools/vibe_pickup.py) document the two synthetic voices. The game uses the dispatch, voyage and secrets banks. | Retain the exact model and voice pack terms, source and evidence of commercial permission for outputs. Confirm any attribution requirements and trailer use. Exclude the synthesis environment from the depot. |
| Finish jingles | [Audio notes](../audio.md) identify 16 Sound takes packed into [victory.wav](../../bank/victory.wav). | Archive the original takes, provenance and terms in effect at creation. Confirm the scope of the output rights. |
| Other music and effects | [Score tools](../../tools/island_scores.py), [effects](../../tools/foley.py), [intro](../../game/intro-music.js), [title](../../game/title-music.js) and [ending](../../game/ending-music.js) document synthesis. The trailer has a separate mix. | Trace each bank and the trailer mix to its source, including any manually supplied or generated components. Check credits and permissions for both distribution and promotion. |
| Store art and footage | [Scene](scene.js) reuses the game’s models and SVG logo. The local trailer project includes scripted camera shots, overlays, music, dialogue and unmodified gameplay screenshots. | Confirm marketing permissions and whether any underlying content needs to be added to the AI disclosure. Retain the master and source separately from the install package. |
| Third-party runtime components | [Build script](../../tools/build.js) embeds Three.js and Fredoka/Nunito notices. Check the actual runtime selected by the final desktop build and its Steam API adapter. | Review release-specific redistribution terms. Include all required notices with the files actually shipped. Keep development SDKs and private credentials outside the depot. |

See Valve’s [Content Survey](https://partner.steamgames.com/doc/gettingstarted/contentsurvey) and [review process](https://partner.steamgames.com/doc/store/review_process).
