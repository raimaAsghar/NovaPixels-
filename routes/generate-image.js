const axios = require("axios");
const FormData = require("form-data");

const GenerateImage = async (req, res, db) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const payload = {
      prompt,
      output_format: "png",
    };

    const response = await axios.postForm(
      "https://api.stability.ai/v2beta/stable-image/generate/ultra",
      axios.toFormData(payload, new FormData()),
      {
        responseType: "arraybuffer",
        headers: {
          Authorization: `Bearer ${process.env.STABILITY_API_KEY}`,
          Accept: "image/*",
        },
      }
    );

    const base64Image = Buffer.from(response.data).toString("base64");
    const imageData = `data:image/png;base64,${base64Image}`;

    db.run(
      "INSERT INTO generated_images (user_id, prompt, image_data) VALUES (?, ?, ?)",
      [req.user.userId, prompt, imageData],
      function (err) {
        if (err) return res.status(500).json({ error: "DB error" });

        res.json({
          success: true,
          imageId: this.lastID,
          imageData,
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: "Image generation failed" });
  }
};

module.exports = { GenerateImage };