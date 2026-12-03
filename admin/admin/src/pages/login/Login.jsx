import { useContext, useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Context } from "../../context/Context";
import "./Login.css";

const Login = () => {
    const { login } = useContext(Context);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [show, setShow] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const submit = async (e) => {
        e.preventDefault();
        if (!email.trim() || !password) {
            setError("Enter your email and password.");
            return;
        }
        setBusy(true);
        setError("");
        try {
            await login(email.trim(), password);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    (err.request ? "Can't reach the server. Check your connection." : "Something went wrong.")
            );
            setBusy(false);
        }
    };

    return (
        <div className="login">
            <form className="login__card" onSubmit={submit} noValidate>
                <span className="login__logo">
                    Humis<span>.</span>
                </span>
                <span className="login__tag">Admin</span>
                <h1 className="login__title">Welcome back</h1>
                <p className="login__sub">Sign in to manage orders, products and content.</p>

                <label className="login__field">
                    <span>Email</span>
                    <div className="login__input">
                        <Mail size={16} />
                        <input
                            type="email"
                            autoComplete="username"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            autoFocus
                        />
                    </div>
                </label>

                <label className="login__field">
                    <span>Password</span>
                    <div className="login__input">
                        <Lock size={16} />
                        <input
                            type={show ? "text" : "password"}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                        />
                        <button
                            type="button"
                            className="login__eye"
                            onClick={() => setShow((v) => !v)}
                            aria-label={show ? "Hide password" : "Show password"}
                        >
                            {show ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                    </div>
                </label>

                {error && <p className="login__error" role="alert">{error}</p>}

                <button className="login__submit" type="submit" disabled={busy}>
                    {busy ? <><Loader2 size={16} className="spin" /> Signing in…</> : "Sign in"}
                </button>
            </form>
        </div>
    );
};

export default Login;
