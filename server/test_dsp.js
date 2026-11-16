const { extractProsodyMetrics } = require('./services/dspService');
const path = require('path');

const testAudioPath = path.join(__dirname, '../python_dsp/test_samples/mabuhay_normal.wav');

extractProsodyMetrics(testAudioPath, 3)
    .then(metrics => console.log("Success! Backend received:", metrics))
    .catch(err => console.error("Integration Failed:", err));