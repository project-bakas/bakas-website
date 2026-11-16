// bakas-kiosk-system/server/services/dspService.js
const { spawn } = require("child_process");
const path = require("path");

const PYTHON_SCRIPT_PATH = path.join(__dirname, "../../python_dsp/prosody_analysis.py");

/**
 * Invokes the Python DSP pipeline to calculate R_vol and R_speed.
 * @param {string} wavFilePath - Absolute path to the saved .wav blob
 * @param {number} syllableCount - Number of syllables identified by the linguistic track
 * @returns {Promise<Object>}
 */

function extractProsodyMetrics(wavFilePath, syllableCount) {
    return new Promise((resolve, reject) => {
        // We now use the global "python" command since the venv was blocked by Windows
        const py = spawn("python", [
            PYTHON_SCRIPT_PATH,
            "--audio", wavFilePath,
            "--syllables", String(syllableCount)
        ]);

        let stdoutData = "";
        let stderrData = "";

        py.stdout.on("data", (chunk) => {
            stdoutData += chunk.toString();
        });

        py.stderr.on("data", (chunk) => {
            stderrData += chunk.toString();
        });

        py.on("close", (code) => {
            if (code !== 0) {
                return reject(new Error(`DSP Script failed (Code ${code}): ${stderrData}`));
            }
            try {
                const parsed = JSON.parse(stdoutData.trim());
                if (parsed.status === "success") {
                    resolve(parsed.metrics);
                } else {
                    reject(new Error(`DSP Error: ${parsed.message}`));
                }
            } catch (err) {
                reject(new Error(`Failed to parse DSP JSON: ${stdoutData}`));
            }
        });
    });
}

module.exports = { extractProsodyMetrics };