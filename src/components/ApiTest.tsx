import { useEffect, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://127.0.0.1:8000";

function ApiTest() {
  const [status, setStatus] = useState("Checking API...");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const testApi = async () => {
      try {
        console.log("ArborVision API URL:", API_URL);

        const response = await fetch(
          `${API_URL}/api/health`,
          {
            method: "GET",
            headers: {
              Accept: "application/json",
            },
          }
        );

        console.log("API HTTP status:", response.status);

        const text = await response.text();

        console.log("API response:", text);

        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status}: ${text}`
          );
        }

        let data;

        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(
            "API returned a response, but it was not valid JSON."
          );
        }

        setStatus("API ONLINE");
        setDetails(JSON.stringify(data, null, 2));
      } catch (error) {
        console.error(
          "ARBORVISION API CONNECTION ERROR:",
          error
        );

        setStatus("API CONNECTION FAILED");

        if (error instanceof Error) {
          setDetails(error.message);
        } else {
          setDetails(String(error));
        }
      } finally {
        setLoading(false);
      }
    };

    testApi();
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#111",
        color: "#fff",
        padding: "60px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h1>ArborVision API Test</h1>

      <p
        style={{
          fontSize: "20px",
          marginTop: "30px",
        }}
      >
        {loading ? "Checking..." : status}
      </p>

      <div
        style={{
          marginTop: "30px",
          padding: "20px",
          background: "#1b1b1b",
          borderRadius: "10px",
          border: "1px solid #333",
        }}
      >
        <strong>API URL</strong>

        <p
          style={{
            wordBreak: "break-all",
            color: "#aaa",
          }}
        >
          {API_URL}
        </p>
      </div>

      <div
        style={{
          marginTop: "20px",
          padding: "20px",
          background: "#1b1b1b",
          borderRadius: "10px",
          border: "1px solid #333",
        }}
      >
        <strong>Response / Error</strong>

        <pre
          style={{
            marginTop: "15px",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            color: "#ccc",
          }}
        >
          {details || "Waiting for response..."}
        </pre>
      </div>
    </div>
  );
}

export default ApiTest;
