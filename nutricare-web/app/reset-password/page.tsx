"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [validRecovery, setValidRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error" | "info">(
    "info"
  );

  useEffect(() => {
    const handleRecoverySession = async () => {
      try {
        const hash = window.location.hash;
        const searchParams = new URLSearchParams(window.location.search);

        const accessTokenFromHash = new URLSearchParams(hash.replace("#", "")).get("access_token");
        const refreshTokenFromHash = new URLSearchParams(hash.replace("#", "")).get("refresh_token");
        const typeFromHash = new URLSearchParams(hash.replace("#", "")).get("type");

        if (
          typeFromHash === "recovery" &&
          accessTokenFromHash &&
          refreshTokenFromHash
        ) {
          const { error } = await supabase.auth.setSession({
            access_token: accessTokenFromHash,
            refresh_token: refreshTokenFromHash,
          });

          if (error) {
            setMessage("This password reset link is invalid or expired.");
            setMessageType("error");
            setValidRecovery(false);
          } else {
            setValidRecovery(true);
            setMessage("Recovery link verified. You can now set a new password.");
            setMessageType("info");
          }

          setCheckingSession(false);
          return;
        }

        const code = searchParams.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            setMessage("This password reset link is invalid or expired.");
            setMessageType("error");
            setValidRecovery(false);
          } else {
            setValidRecovery(true);
            setMessage("Recovery link verified. You can now set a new password.");
            setMessageType("info");
          }

          setCheckingSession(false);
          return;
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (session) {
          setValidRecovery(true);
          setMessage("Recovery session found. You can now set a new password.");
          setMessageType("info");
        } else {
          setValidRecovery(false);
          setMessage("No valid recovery session found. Please request a new reset link.");
          setMessageType("error");
        }
      } catch (error) {
        console.error("SESSION CHECK ERROR:", error);
        setValidRecovery(false);
        setMessage("Something went wrong while checking your reset link.");
        setMessageType("error");
      } finally {
        setCheckingSession(false);
      }
    };

    handleRecoverySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") {
        setValidRecovery(true);
        setCheckingSession(false);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!password || !confirmPassword) {
      setMessage("Please fill in both password fields.");
      setMessageType("error");
      return;
    }

    if (password.length < 6) {
      setMessage("Password must be at least 6 characters.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      setMessageType("error");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const { error } = await supabase.auth.updateUser({
        password: password,
      });

      if (error) {
        throw error;
      }

      setMessage("Your password has been updated successfully. You can now log in with your new password.");
      setMessageType("success");

      setPassword("");
      setConfirmPassword("");

      await supabase.auth.signOut();
    } catch (error: any) {
      console.error("UPDATE PASSWORD ERROR:", error);
      setMessage(error?.message || "Failed to update password.");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={styles.page}>
      <div style={styles.wrapper}>
        <div style={styles.topCard}>
          <h1 style={styles.topCardTitle}>Reset Password</h1>
          <p style={styles.topCardText}>
            Enter your new password below to regain access to your NutriCare account.
          </p>
        </div>

        <div style={styles.formCard}>
          {checkingSession ? (
            <div style={styles.centerBox}>
              <div style={styles.loader}></div>
              <p style={styles.infoText}>Checking reset link...</p>
            </div>
          ) : (
            <>
              {message ? (
                <div
                  style={{
                    ...styles.messageBox,
                    ...(messageType === "success"
                      ? styles.successBox
                      : messageType === "error"
                      ? styles.errorBox
                      : styles.infoBox),
                  }}
                >
                  {message}
                </div>
              ) : null}

              {validRecovery && (
                <form onSubmit={handleUpdatePassword} style={styles.form}>
                  <div style={styles.inputGroup}>
                    <label style={styles.label}>New Password</label>
                    <input
                      type="password"
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={styles.input}
                      disabled={loading}
                    />
                  </div>

                  <div style={styles.inputGroup}>
                    <label style={styles.label}>Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      style={styles.input}
                      disabled={loading}
                    />
                  </div>

                  <button type="submit" style={styles.primaryButton} disabled={loading}>
                    {loading ? "Updating..." : "Update Password"}
                  </button>
                </form>
              )}

              {!validRecovery && !checkingSession && (
                <div style={styles.centerBox}>
                  <p style={styles.subText}>
                    This link may already be used or expired. Go back to the app and request a new reset link.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    margin: 0,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "#DDE8F2",
    padding: "24px",
    fontFamily: "Arial, sans-serif",
  },
  wrapper: {
    width: "100%",
    maxWidth: "420px",
  },
  topCard: {
    background: "#0A4A6A",
    color: "#FFFFFF",
    borderRadius: "28px",
    padding: "30px 24px",
    marginBottom: "22px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.12)",
    textAlign: "center",
  },
  topCardTitle: {
    margin: 0,
    fontSize: "30px",
    fontWeight: 700,
  },
  topCardText: {
    marginTop: "12px",
    marginBottom: 0,
    fontSize: "15px",
    lineHeight: 1.6,
    opacity: 0.95,
  },
  formCard: {
    background: "#FFFFFF",
    borderRadius: "24px",
    padding: "24px 20px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.08)",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  label: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#1E2A32",
  },
  input: {
    padding: "14px 16px",
    borderRadius: "14px",
    border: "1px solid #B8C7D3",
    fontSize: "15px",
    outline: "none",
    background: "#F8FBFD",
  },
  primaryButton: {
    marginTop: "4px",
    background: "#89C35B",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "16px",
    padding: "15px 18px",
    fontSize: "16px",
    fontWeight: 700,
    cursor: "pointer",
  },
  messageBox: {
    borderRadius: "14px",
    padding: "14px 16px",
    fontSize: "14px",
    lineHeight: 1.5,
    marginBottom: "16px",
  },
  successBox: {
    background: "#E8F6DD",
    color: "#2E6B1F",
    border: "1px solid #B8DEA2",
  },
  errorBox: {
    background: "#FDEAEA",
    color: "#B42318",
    border: "1px solid #F5B5B5",
  },
  infoBox: {
    background: "#EAF4FB",
    color: "#0A4A6A",
    border: "1px solid #B8D7EA",
  },
  centerBox: {
    textAlign: "center",
    padding: "10px 4px",
  },
  infoText: {
    marginTop: "12px",
    color: "#4C6472",
    fontSize: "14px",
  },
  subText: {
    marginTop: "6px",
    color: "#4C6472",
    fontSize: "14px",
    lineHeight: 1.5,
  },
  loader: {
    width: "36px",
    height: "36px",
    border: "4px solid #D7E5EF",
    borderTop: "4px solid #0A4A6A",
    borderRadius: "50%",
    margin: "0 auto",
    animation: "spin 1s linear infinite",
  },
};