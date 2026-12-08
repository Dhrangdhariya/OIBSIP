import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import client from "../api/client";

export default function VerifyEmailPage() {
  const { token } = useParams();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    client
      .get(`/auth/verify-email/${token}`)
      .then((res) => {
        if (cancelled) return;
        setStatus("success");
        setMessage(res.data.message);
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setMessage(err.response?.data?.message || "Verification failed");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <div className="auth-page">
      <div className="auth-form">
        <h1>Email verification</h1>
        {status === "verifying" && <p>Verifying your email…</p>}
        {status === "success" && (
          <>
            <p className="alert alert-success">{message}</p>
            <Link to="/login">Go to login</Link>
          </>
        )}
        {status === "error" && (
          <>
            <p className="alert alert-error">{message}</p>
            <Link to="/register">Back to sign up</Link>
          </>
        )}
      </div>
    </div>
  );
}
