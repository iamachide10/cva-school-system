export const getTest = (req, res) => {
  res.json({
    success: true,
    message: "Backend connected",
    time: new Date().toISOString(),
  });
};