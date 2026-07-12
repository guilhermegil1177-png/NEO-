import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Cpu, Lock } from "lucide-react";
import { toast } from "sonner";

const Login = () => {
  const { user, loading, signIn } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/" replace />;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await signIn(email, password);
    setSubmitting(false);
    if (error) {
      toast.error("Acesso negado", { description: error.message });
      return;
    }
    toast.success("Neo Online");
    nav("/", { replace: true });
  };

  return (
    <div
      data-farda="neo"
      className="min-h-[100dvh] flex items-center justify-center bg-background px-4"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 h-96 w-96 orb opacity-50" />
        <div className="absolute bottom-1/4 right-1/4 h-72 w-72 orb opacity-40" />
      </div>

      <form
        onSubmit={onSubmit}
        className="relative w-full max-w-sm surface-elevated rounded-2xl p-6 md:p-8 space-y-5 animate-fade-up"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="h-12 w-12 rounded-2xl bg-primary/15 border border-primary/40 flex items-center justify-center">
            <Cpu className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight glow-text">Casa do Neo</h1>
          <p className="text-xs uppercase tracking-[0.22em] text-muted-foreground">
            Acesso Mestre
          </p>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs uppercase tracking-wider">
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="neo@casa.do"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs uppercase tracking-wider">
              Senha
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>

        <Button type="submit" disabled={submitting} className="w-full">
          <Lock className="h-4 w-4 mr-2" />
          {submitting ? "A autenticar…" : "Entrar"}
        </Button>

        <p className="text-[10px] text-center text-muted-foreground">
          Sessão exclusiva · Apenas Neo
        </p>
      </form>
    </div>
  );
};

export default Login;