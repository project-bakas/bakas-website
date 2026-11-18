const { parseFile } = require('music-metadata');
const { upsertActiveAudioSession } = require('../models/KioskSession');
const { analyzeProsody } = require('./subtasks/dspEngine');
const { syllabify } = require('./subtasks/syllabificationEngine');
const { transliterateText } = require('./subtasks/transliterationEngine');

async function processBakasAudio(file, sessionId, userSyllables) {
    const metadata = await parseFile(file.path);
    const durationSeconds = metadata.format.duration;
    const sampleRateHz = metadata.format.sampleRate;

    if (!Number.isFinite(durationSeconds) || !Number.isFinite(sampleRateHz)) {
        throw new Error('Audio duration or sample rate could not be determined.');
    }

    // DB Integration
    const dbRecord = await upsertActiveAudioSession({
        sessionId,
        filePath: file.filename,
        durationSeconds: file.duration,
        sampleRateHz: file.sampleRate
    });

    // Transcription (Mocked/Stubbed)
    const transcribedText = "mabuhay biñan"; // Placeholder for actual transcription logic

    // Syllabication Logic
    const syllableObjects = syllabify(transcribedText);
    // Filter out standalone consonants to get the true spoken syllable count for DSP
    const spokenSyllableCount = syllableObjects.filter(s => s.vowel !== null).length;

    // DSP Analysis
    const dspMetrics = await analyzeProsody(file.path, spokenSyllableCount, userSyllables);

    // Transliteration
    const transliterationData = transliterateText(transcribedText);
    const baybayinGlyphMap = transliterationData.glyphMap;

    // G-Code Compilation (Mocked/Stubbed)
    const finalGCode = "G21\nG90\nG0 Z5.0\n; Placeholder G-code"; 

    // The API route receives this mixed payload of real and mock data
    return {
        fileId: file.filename,
        durationSeconds,
        sampleRateHz,
        text: transcribedText,
        syllables: syllableObjects,
        syllableCount: spokenSyllableCount,
        session: dbRecord,
        metrics: dspMetrics,
        baybayin: baybayinGlyphMap,
        gcode: finalGCode
    };
}

module.exports = { processBakasAudio };