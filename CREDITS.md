# Image credits

All manuscript photography in `src/assets/manuscripts/` comes from Wikimedia
Commons. Licenses were checked on each file page on 2026-07-22. Files were
downscaled and, where noted, cropped; no other edits. `tools/fetch-images.sh`
reproduces the downloads.

| File | Artifact | Source | License |
|---|---|---|---|
| `p52-recto.jpg` | Papyrus 52 (John Rylands Greek P 457), recto, John 18:31-33, c. AD 125-175. John Rylands Library, Manchester. | [Commons](https://commons.wikimedia.org/wiki/File:Manchester,_John_Rylands_Library_Ms_Greek_P_457_(Papyrus_52)_recto_John_18,_31-33.jpg) | Public domain |
| `p46-romans.jpg` | Papyrus 46 (Chester Beatty BP II ff. 15 & 90), bifolio with Romans 11 and the end of Philippians / beginning of Colossians, c. AD 200. Chester Beatty, Dublin. | [Commons](https://commons.wikimedia.org/wiki/File:Bifolio_from_Paul%27s_Letter_to_the_Romans,_the_end_of_Paul%27s_Letter_to_the_Philippians_and_the_beginning_of_Paul%27s_Letter_to_the_Colossians.jpg) | Public domain |
| `sinaiticus-matt6.jpg` | Codex Sinaiticus, Matthew 6:4-32 (includes the Lord's Prayer), 4th century. | [Commons](https://commons.wikimedia.org/wiki/File:Codex_Sinaiticus_Matthew_6,4-32.JPG) | Public domain |
| `poxy5100-letter.jpg` | P.Oxy. 5100, private letter of Hymenaeus to Dionysius, 18 May c. AD 136, Oxyrhynchus. Cropped to remove the scale ruler. | [Commons](https://commons.wikimedia.org/wiki/File:POxy_5100.jpg) | Public domain |
| `proof-witness` (runtime photo, not in git) | Papyrus 52 (John Rylands Greek P 457), verso, John 18:37-38, c. AD 150; the fragment keeps part of μαρτυρήσω ("to testify"). John Rylands Library, Manchester. Centred on black for the home proof band. | [Commons](https://commons.wikimedia.org/wiki/File:Manchester,_John_Rylands_Library_Ms_Greek_P_457_(Papyrus_52)_verso_John_18,_37-38.jpg) | Public domain |
| `hero-manuscripts` (runtime photo, not in git) | Composite of three images above: the Great Isaiah Scroll (first strip), Papyrus 46 and P.Oxy. 5100, on black, for the home hero. | see the rows above | Public domain |
| `isaiah-scroll.jpg` | The Great Isaiah Scroll (1QIsaᵃ), c. 125 BC, Qumran. Israel Museum, Jerusalem. | [Commons](https://commons.wikimedia.org/wiki/File:Great_Isaiah_Scroll.jpg) | Public domain |
| `flood-tablet.jpg` | The Flood Tablet (Tablet XI of the Epic of Gilgamesh), 7th century BC, Library of Ashurbanipal. British Museum. | [Commons](https://commons.wikimedia.org/wiki/File:British_Museum_Flood_Tablet.jpg) | CC0 (public-domain dedication) |
| `myrrhbearers.jpg` | Artwork. William-Adolphe Bouguereau, *Les saintes femmes au tombeau* ("The Holy Women at the Tomb"), 1890. | [Commons](https://commons.wikimedia.org/wiki/File:William-Adolphe_Bouguereau_(1825-1905)_-_Le_saintes_femmes_au_tombeau_(1890)_img_2.jpg) | Public domain |
| `empty-tomb-angel.jpg` | Artwork. Russian Orthodox icon, *Myrrhbearers at the Tomb*, Arkhangelsk lands, first half of the 17th century. Winter Palace hall 143, State Hermitage Museum, St. Petersburg. Photo by Netelo. | [Commons](https://commons.wikimedia.org/wiki/File:Hermitage_hall_143_-_11_-_Icon_with_Myrrhbearers_at_the_Tomb.jpg) | CC BY-SA 4.0 (attribution: Netelo) |
| `jerusalem-tomb.jpg` | Photo. The Garden Tomb, a first-century rock-cut/rolling-stone tomb, Jerusalem. Photo by Bukvoed. | [Commons](https://commons.wikimedia.org/wiki/File:Jerusalem-Garden-Tomb-KTM-1271.jpg) | CC BY 4.0 (attribution: Bukvoed) |

UI screenshots in `src/assets/shots/` are captures of the Origo research
application itself (see `tools/capture.mjs`); demo JSON in `src/demos/` is
frozen output of its live APIs.

## Recommendation headshots

- Marcia Suzuki: cropped from the portrait on Shema Bible Translation's About page, https://www.shemaywam.com/about (image https://static.wixstatic.com/media/c93b81_d748c4fe50ec408299ba9f0a367bc4e6~mv2.png). Used with her consent for Origo's donor pitches.
- Reinier de Blois: cropped from the portrait on the Nida Institute for Biblical Scholarship site, https://nida-institute.org/images/reinier.png (supplied by Joshua).
- Elizabeth Robar: cropped from the leadership portrait on Scriptura's About page, https://www.scriptura.org/about-us/#leadership (image https://www.scriptura.org/wp-content/uploads/2025/01/Elizabeth_Robar.jpg, credited there to Douglas Robar Photography).

## Fonts

- Lora, Playfair Display and Source Sans 3 (SIL Open Font License 1.1), self-hosted from the copies in obt-cdt-site (`scripts/fetch-fonts.mjs` there), following SIL Global's website type.
- Gentium 7.000 (SIL Open Font License 1.1, Reserved Font Names "Gentium" and "SIL"), SIL Global's unmodified web font `Gentium-Regular.woff2` from https://software.sil.org/gentium/download/ (read 2026-12-03); not subset, because a subset is a Modified Version that may not use a Reserved Font Name. Licence: `public/fonts/Gentium-OFL.txt`. Used for the Greek line on the home page.
- Caveat 500, latin subset (SIL Open Font License 1.1, no Reserved Font Name), from Google Fonts (read 2026-12-03). Licence: `public/fonts/Caveat-OFL.txt`. Used for short section labels (decision W-02/4).

## Greek text

- The Lord's Prayer line on the home page (Matthew 6:9) is from the SBL Greek New Testament, Michael W. Holmes, editor (Society of Biblical Literature and Logos Bible Software, 2010), licensed CC BY 4.0; read from MACULA Greek's SBLGNT files.
