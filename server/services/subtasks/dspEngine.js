const { execFile } = require("child_process");
const path = require("path");

const PYTHON_SCRIPT_PATH = path.join(__dirname, "../../../python_dsp/prosody_analysis.py");

function analyzeProsody(filePath, syllables) {
   return new Promise((resolve, reject) => {
        execFile('python', [PYTHON_SCRIPT_PATH, '--audio', filePath, '--syllables', syllables], (error, stdout, stderr) => {
            if (error) {
                return reject(stderr || error.message);
            }
            try {
                const result = JSON.parse(stdout); 
                resolve(result);
            } catch (parseError) {
                reject("Failed to parse Python output: " + stdout);
            }
        });
    });
}

module.exports = { analyzeProsody };