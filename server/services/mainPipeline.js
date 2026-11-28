const { parseFile } = require('music-metadata');
const fs = require('node:fs/promises');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg');
ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const { upsertActiveAudioSession } = require('../models/KioskSession');
const { analyzeProsody } = require('./subtasks/dspEngine');
const { syllabify } = require('./subtasks/syllabificationEngine');
const { transliterateText } = require('./subtasks/transliterationEngine');

async function processBakasAudio(file, sessionId, manualTranscript) {
    const wavFilePath = `${file.path}.wav`;
    await new Promise((resolve, reject) => {
        ffmpeg(file.path)
            .toFormat('wav')
            .audioChannels(1) // Mono channel is usually best for Python DSP
            .on('end', resolve)
            .on('error', reject)
            .save(wavFilePath);
    });

    const metadata = await parseFile(wavFilePath);

    const dbRecord = await upsertActiveAudioSession({
        sessionId,
        filePath: wavFilePath,
        durationSeconds: metadata.format.duration,
        sampleRateHz: metadata.format.sampleRate,
    });

    // Transcription (Mocked/Stubbed)
    const transcribedText = manualTranscript || "mabuhay pup"; // Placeholder for actual transcription logic

    // Syllabication Logic
    const syllableObjects = syllabify(transcribedText);
    const spokenSyllableCount = syllableObjects.filter(s => s.vowel !== null).length;

    // DSP Analysis
    const dspMetrics = await analyzeProsody(wavFilePath, spokenSyllableCount);

    // Transliteration
    const transliterationData = transliterateText(transcribedText, dspMetrics);
    const baybayinGlyphMap = transliterationData.glyphMap;

    // G-Code Compilation (Mocked/Stubbed)
    const finalGCode = "G21\nG90\nG0 Z5.0\n; Placeholder G-code";

    await fs.unlink(wavFilePath).catch(() => console.log("WAV cleanup skipped"));

    // The API route receives this mixed payload of real and mock data
    return {
        fileId: wavFilePath,
        session: dbRecord,
        text: transcribedText,
        syllables: syllableObjects,
        syllableCount: spokenSyllableCount,
        metrics: dspMetrics,
        baybayin: baybayinGlyphMap,
        glyphVectors: baybayinGlyphMap,
        strokeModifiers: baybayinGlyphMap[0]?.strokeModifiers || null,
        gcode: finalGCode
    };
}

module.exports = { processBakasAudio };