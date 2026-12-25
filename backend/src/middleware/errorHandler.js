export function errorHandler(error, req, res, next) {
  console.error(error);
if (error.code === "23505") return res.status(409).json({ message: "That already exists" });
const status = error.code?.startsWith("2") ? 400 : error.status || 500;
if (status === 400) return res.status(400).json({ message: "Check the values you entered" });
  res.status(status).json({
    message: status === 500 ? "Something went wrong" : error.message,
  });
}