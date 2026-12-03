import React, { useState, useContext, useEffect, useRef } from "react";
import "./Auth.css";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { Context } from "../../context/Context";

export default function Auth({ onClose, setIsAuthOpen }) {
    const [mode, setMode] = useState("login"); // "login" | "signup"
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false); // NEW: tracks submit state
    const navigate = useNavigate();

    const { API_URL, setToken } = useContext(Context);

    const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const googleBtnRef = useRef(null);
    const [googleFailed, setGoogleFailed] = useState(!GOOGLE_CLIENT_ID);

    const handleGoogleCredential = async (resp) => {
        setLoading(true);
        try {
            const response = await axios.post(`${API_URL}/auth/google`, { credential: resp.credential });
            setToken(response.data.token);
            localStorage.setItem("token", response.data.token);
            toast.success("Logged in with Google!");
            setIsAuthOpen(false);
            navigate("/");
        } catch (error) {
            const message = error.response?.data?.message || "Google sign-in failed";
            setFormError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };
    const googleCallbackRef = useRef(handleGoogleCredential);
    googleCallbackRef.current = handleGoogleCredential;

    useEffect(() => {
        if (!GOOGLE_CLIENT_ID) return;
        const init = () => {
            if (!window.google?.accounts?.id || !googleBtnRef.current) return;
            window.google.accounts.id.initialize({
                client_id: GOOGLE_CLIENT_ID,
                callback: (r) => googleCallbackRef.current(r),
            });
            googleBtnRef.current.innerHTML = "";
            window.google.accounts.id.renderButton(googleBtnRef.current, {
                theme: "outline",
                size: "large",
                text: "continue_with",
                shape: "rectangular",
                width: Math.min(Math.max(googleBtnRef.current.offsetWidth, 200), 400),
            });
        };
        if (window.google?.accounts?.id) {
            init();
            return;
        }
        let script = document.getElementById("google-gsi");
        if (!script) {
            script = document.createElement("script");
            script.id = "google-gsi";
            script.src = "https://accounts.google.com/gsi/client";
            script.async = true;
            script.defer = true;
            document.head.appendChild(script);
        }
        const onError = () => setGoogleFailed(true);
        script.addEventListener("load", init);
        script.addEventListener("error", onError);
        return () => {
            script.removeEventListener("load", init);
            script.removeEventListener("error", onError);
        };
    }, [GOOGLE_CLIENT_ID]);

    const handleClose = () => {
        if (loading) return; // prevent closing mid-submit
        setIsAuthOpen(false);
        navigate("/");
    };

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [errors, setErrors] = useState({});
    const [shake, setShake] = useState(false);
    const [formError, setFormError] = useState("");

    const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

    const validate = () => {
        const nextErrors = {};

        if (mode === "signup" && fullName.trim().length < 2) {
            nextErrors.fullName = "Enter your full name";
        }

        if (!email.trim()) {
            nextErrors.email = "Email or phone is required";
        } else if (email.includes("@") && !isValidEmail(email)) {
            nextErrors.email = "That email address doesn't look right";
        }

        if (!password) {
            nextErrors.password = "Password is required";
        } else if (password.length < 6) {
            nextErrors.password = "Password must be at least 6 characters";
        }

        return nextErrors;
    };

    const triggerShake = () => {
        setShake(true);
        setTimeout(() => setShake(false), 400);
    };

    const submitHandler = async (e) => {
        e.preventDefault();

        const nextErrors = validate();
        setErrors(nextErrors);

        if (Object.keys(nextErrors).length > 0) {
            triggerShake();
            return;
        }

        setLoading(true); // disable inputs + start button animation

        try {
            if (mode === "signup") {
                const signupData = { username: fullName, email, password };
                const response = await axios.post(`${API_URL}/auth/register`, signupData);

                setToken(response.data.token);
                localStorage.setItem("token", response.data.token);
                toast.success("Account created successfully!");
                setIsAuthOpen(false);
                navigate("/");

            } else {
                const loginData = { email, password };
                const response = await axios.post(`${API_URL}/auth/login`, loginData);

                setToken(response.data.token);
                localStorage.setItem("token", response.data.token);
                toast.success("Logged in successfully!");
                setIsAuthOpen(false);
                navigate("/");
            }
        } catch (error) {
            console.error("Error submitting form:", error);
            const message = error.response?.data?.message || "Something went wrong";
            setFormError(message);      // NEW: show inline in form
            triggerShake();              // NEW: reuse your existing shake animation
            toast.error(message);        // optional: keep if you still want the toast too
        } finally {
            setLoading(false);
        }
    };

    
    const switchMode = (nextMode) => {
        if (loading) return;
        setMode(nextMode);
        setErrors({});
    };

    const clearFieldError = (field) => {
        if (errors[field]) {
            setErrors((prev) => {
                const copy = { ...prev };
                delete copy[field];
                return copy;
            });
        }
    };


    return (
        <div className="elixir-overlay">
            <div
                className={`elixir-modal${shake ? " elixir-shake" : ""}`}
                role="dialog"
                aria-modal="true"
                aria-labelledby="elixir-title"
            >
                <button
                    type="button"
                    className="elixir-close"
                    onClick={handleClose}
                    disabled={loading}
                    aria-label="Close login dialog"
                >
                    &times;
                </button>

                <div className="elixir-brand"></div>
                <h1 id="elixir-title" className="elixir-heading">
                    {mode === "login" ? "Welcome Back" : "Create Account"}
                </h1>

                <form className="elixir-form" onSubmit={submitHandler} noValidate>
                    {formError && (
                        <div className="elixir-form-error" role="alert">
                            {formError}
                        </div>
                    )}
                    {mode === "signup" && (
                        <div className="elixir-field">
                            <label htmlFor="elixir-fullname" className="elixir-label">
                                FULL NAME
                            </label>
                            <input
                                id="elixir-fullname"
                                type="text"
                                className={`elixir-input${errors.fullName ? " elixir-input-error" : ""}`}
                                placeholder="Enter your full name"
                                value={fullName}
                                disabled={loading}
                                onChange={(e) => {
                                    setFullName(e.target.value);
                                    clearFieldError("fullName");
                                }}
                            />
                            {errors.fullName && (
                                <p className="elixir-error">{errors.fullName}</p>
                            )}
                        </div>
                    )}

                    <div className="elixir-field">
                        <label htmlFor="elixir-email" className="elixir-label">
                            EMAIL
                        </label>
                        <input
                            id="elixir-email"
                            type="text"
                            className={`elixir-input${errors.email ? " elixir-input-error" : ""}`}
                            placeholder="Enter your email address"
                            value={email}
                            disabled={loading}
                            onChange={(e) => {
                                setEmail(e.target.value);
                                clearFieldError("email");
                            }}
                        />
                        {errors.email && <p className="elixir-error">{errors.email}</p>}
                    </div>

                    <div className="elixir-field">
                        <div className="elixir-field-row">
                            <label htmlFor="elixir-password" className="elixir-label">
                                PASSWORD
                            </label>
                            {mode === "login" && (
                                <a href="#forgot" className="elixir-link">
                                    FORGOT PASSWORD?
                                </a>
                            )}
                        </div>
                        <div className="elixir-password-wrap">
                            <input
                                id="elixir-password"
                                type={showPassword ? "text" : "password"}
                                className={`elixir-input${errors.password ? " elixir-input-error" : ""}`}
                                placeholder="Enter your password"
                                value={password}
                                disabled={loading}
                                onChange={(e) => {
                                    setPassword(e.target.value);
                                    clearFieldError("password");
                                }}
                            />
                            <button
                                type="button"
                                className="elixir-eye"
                                onClick={() => setShowPassword((s) => !s)}
                                disabled={loading}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8M9.3 5.3A10.4 10.4 0 0112 5c6 0 9.5 6 9.5 7a11.7 11.7 0 01-3 3.6M6.4 6.7C3.9 8.3 2.5 10.7 2.5 12c0 1 3.5 7 9.5 7 1.2 0 2.3-.2 3.4-.6"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        />
                                    </svg>
                                ) : (
                                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                        <path
                                            d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinejoin="round"
                                        />
                                        <circle cx="12" cy="12" r="2.7" stroke="currentColor" strokeWidth="1.5" />
                                    </svg>
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="elixir-error">{errors.password}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className={`elixir-submit${loading ? " elixir-submit-loading" : ""}`}
                        disabled={loading}
                    >
                        {loading ? (
                            <span className="elixir-spinner" aria-label="Loading"></span>
                        ) : mode === "login" ? (
                            "LOGIN"
                        ) : (
                            "SIGN UP"
                        )}
                    </button>
                </form>

                <div className="elixir-divider">
                    <span>OR</span>
                </div>

                <div className="elixir-social-row">
                    <div ref={googleBtnRef} className="elixir-google-slot" />
                    {googleFailed && (
                        <p className="elixir-error" role="alert">
                            Google sign-in is unavailable right now. Please use email and password.
                        </p>
                    )}
                </div>

                <p className="elixir-footer">
                    {mode === "login" ? (
                        <>
                            Don&apos;t have an account?{" "}
                            <button
                                type="button"
                                className="elixir-link-btn"
                                onClick={() => switchMode("signup")}
                            >
                                Sign Up
                            </button>
                        </>
                    ) : (
                        <>
                            Already have an account?{" "}
                            <button
                                type="button"
                                className="elixir-link-btn"
                                onClick={() => switchMode("login")}
                            >
                                Login
                            </button>
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}