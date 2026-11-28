# prosody_analysis.py
import argparse
import json
import sys
import numpy as np
import thresholds as config
import audio_cleanup as ac

def analyze(filepath, syllables):
    # 1. Load Audio
    audio, sr = ac.load_audio(filepath)
    
    # 2. Execute 3-Stage Pipeline
    gated = ac.apply_spectral_gating(audio, sr)
    filtered = ac.apply_bandpass(gated, sr)
    clean_audio = ac.trim_silence(filtered, sr)
    
    # 3. Calculate R_vol
    rms_user = float(np.sqrt(np.mean(clean_audio ** 2)))
    r_vol_raw = rms_user / config.BASELINE_RMS
    r_vol = round(max(config.MIN_RVOL, min(r_vol_raw, config.MAX_RVOL)), 2)
    
    # 4. Calculate R_speed and Feedrate
    duration = len(clean_audio) / float(sr)
    sec_per_syllable = max(duration / max(1, syllables), 1e-4)
    r_speed_raw = config.BASELINE_SEC_PER_SYLLABLE / sec_per_syllable
    feedrate = int(max(config.MIN_FEEDRATE, min(round(config.BASE_FEEDRATE * r_speed_raw), config.MAX_FEEDRATE)))
    r_speed = round(feedrate / float(config.BASE_FEEDRATE), 2)
    
    return {
        "status": "success",
        "metrics": {
            "r_vol": r_vol,
            "r_speed": r_speed,
            "rvol": r_vol,
            "rspeed": r_speed,
            "feedrate": feedrate,
            "calculatedFeedrate": feedrate,
            "scaledHeightMm": round(40 * r_vol, 2),
            "duration": round(duration, 3),
            "raw_rms": round(rms_user, 5),
            "raw_sec_per_syllable": round(sec_per_syllable, 4)
        }
    }

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--audio", required=True)
    parser.add_argument("--syllables", type=int, required=True)
    args = parser.parse_args()

    try:
        result = analyze(args.audio, args.syllables)
        print(json.dumps(result))
    except Exception as e:
        print(json.dumps({"status": "error", "message": str(e)}), file=sys.stderr)
        sys.exit(1)