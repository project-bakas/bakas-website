// server/controllers/transliterationController.js

// Placeholder controller to set up the transliteration-pipeline branch
const transliterate = async (req, res) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({ error: "text is required" });
    }

    // TODO: replace with the real transliteration logic
    return res.status(200).json({ original: text, transliterated: text });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { transliterate };