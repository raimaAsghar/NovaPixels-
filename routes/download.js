const Download = (db) => (req, res) => {
  const imageId = req.params.imageId;

  db.get(
    "SELECT * FROM generated_images WHERE id = ? AND user_id = ?",
    [imageId, req.user.userId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: "Database error" });
      }

      if (!row) {
        return res.status(404).json({ error: "Image not found" });
      }

      // Extract base64 data
      const base64Data = row.image_data.split(",")[1];
      const buffer = Buffer.from(base64Data, "base64");

      res.setHeader("Content-Type", "image/png");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="generated-image-${imageId}.png"`
      );
      res.send(buffer);
    }
  );
};

module.exports = { Download };