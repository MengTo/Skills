---
name: animate-a-station-sign
description: Build an illuminated station sign in a Three.js room with a Japanese title, sweeping text changes, cached weather and air quality. Use for the lightbox or room moniker above a door or bed.
---

# Animate a station sign

![The sign over the bed switches to a Tokyo temperature](references/sign.jpg)

At the doorway, the viewer should be able to read a complete line before it changes. In Room 07 the sign above the bed establishes the location, then shows a temperature and an air quality reading.

## Paint the messages once

1. Fit an opaque back, a recessed luminous panel, a narrow metal return and a dusty glass cover. Leave a dark margin around the text. Keep the brightest part inside the letters.
2. Wait for the fonts to load. Give the Japanese title its own texture so its tracking stays consistent. Check that all four glyphs render. Set the Latin lines on a 1536 × 300 canvas per row. Sum the measured glyph widths plus tracking, then center the result within the middle 80 percent.
3. Pack the rows into one atlas. In the shader, clamp row UVs inside half a texel and isolate the padding when sampling blur. Fade the dot grid to its average coverage when a pixel spans more than one cell. Test this while moving backward.

## Let the fixture stay lit

Use [sign.mjs](scripts/sign.mjs) with elapsed seconds and a cached observation. The returned mix drives the transition from the title to the active caption. Paint new rows only when the observation changes. Send the chosen row and mix as uniforms. Change between the two data rows with a short wipe. Offset the wipe slightly per row of lamps. Keep the emission floor above zero, even when the caption changes.

Add a tight halo and warm spill on the wall immediately below the housing. Mask spill at the metal rim. In reduced motion, hold a complete line and change it without a sweep. If a puzzle takes control, pin its caption until the puzzle releases it.

## Keep the data honest

For daily readings, have a server fetch and store a timestamp, temperature in °C, condition and AQI with a known scale. Read the same record on the sign and laptop. Use the last valid record through a brief outage. Room 07 drops weather after 28 hours and falls back to a two-part message. Test zero degrees, AQI zero, a long condition, an invalid date and a disconnected browser.
