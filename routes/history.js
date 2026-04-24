const History = (db) => (req, res) => {
  const page = Number.parseInt(req.query.page) || 0;
  const limit = Number.parseInt(req.query.limit) || 12;
  const offset = page * limit;

  db.get(
    "SELECT COUNT(*) as total FROM generated_images WHERE user_id = ?",
    [req.user.userId],
    (err, countResult) => {
      if (err) return res.status(500).json({ error: "Database error" });

      const total = countResult.total;
      const hasMore = offset + limit < total;

      db.all(
        "SELECT id, prompt, created_at FROM generated_images WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?",
        [req.user.userId, limit, offset],
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Database error" });

          res.json({ items: rows, hasMore, total, page });
        }
      );
    }
  );
};

module.exports = { History };
