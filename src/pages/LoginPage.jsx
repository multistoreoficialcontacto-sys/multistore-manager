import { useState } from "react";
import { Crown, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { authRepository } from "../repositories/authRepository";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try { await authRepository.signIn(email, password); }
    catch (err) {
      const messages = {
        "auth/invalid-credential": "El correo o la contraseña son incorrectos.",
        "auth/too-many-requests": "Demasiados intentos. Probá nuevamente más tarde.",
        "auth/invalid-email": "Ingresá un correo electrónico válido."
      };
      setError(messages[err.code] || "No se pudo iniciar sesión. Revisá tus datos.");
    } finally { setLoading(false); }
  };

  return (
    <main className="login-screen">
      <div className="login-glow login-glow-one" /><div className="login-glow login-glow-two" />
      <section className="login-brand-side">
        <div className="login-logo"><Crown size={38} /><span>MULTI-STORE</span></div>
        <div className="login-visual"><div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" /><div className="visual-crown"><Crown size={105} strokeWidth={1.1} /></div><div className="visual-caption"><span>ONE PLACE.</span><span>ALL YOUR BRANDS.</span></div></div>
        <p className="login-side-foot">UN SOLO ESPACIO PARA TODOS TUS NEGOCIOS.</p>
      </section>
      <section className="login-form-side">
        <form className="login-card" onSubmit={submit}>
          <div className="login-mobile-logo"><Crown size={30} /> MULTI-STORE</div>
          <span className="eyebrow">PANEL DE ADMINISTRACIÓN</span>
          <h1>Bienvenido<span>.</span></h1>
          <p className="login-subtitle">Ingresá a tu espacio de trabajo para continuar.</p>
          <label className="field"><span>Correo electrónico</span><div className="input-icon"><Mail size={17} /><input type="email" autoComplete="username" required placeholder="tu correo electrónico" value={email} onChange={(e) => setEmail(e.target.value)} /></div></label>
          <label className="field"><span>Contraseña</span><div className="input-icon"><LockKeyhole size={17} /><input type={showPassword ? "text" : "password"} autoComplete="current-password" required placeholder="Ingresá tu contraseña" value={password} onChange={(e) => setPassword(e.target.value)} /><button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary login-submit" disabled={loading}>{loading ? <><span className="button-spinner" /> Ingresando...</> : "Ingresar al panel"}</button>
          <div className="login-secure"><ShieldCheck size={15} /> Acceso privado y protegido</div>
        </form>
        <span className="login-copyright">© 2026 MULTI-STORE · PANEL DE ADMINISTRACIÓN</span>
      </section>
    </main>
  );
}
