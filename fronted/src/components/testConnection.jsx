import { useEffect, useState } from "react";
import { apiGet } from "../api/client";

export default function TestConnection() {
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const data = await apiGet("/api/test");
        setMessage(data.message);
        setStatus("success");
      } catch (err) {
        setMessage(err.message);
        setStatus("error");
      }
    };

    checkConnection();
  }, []);

  if (status === "loading") return <p>Connecting to backend...</p>;
  if (status === "error") return <p style={{ color: "red" }}>Error: {message}</p>;
  return <p style={{ color: "green" }}>{message}</p>;
}