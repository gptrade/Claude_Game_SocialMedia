import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { GameProvider } from "./game/store";
import { initAnalytics } from "./lib/analytics";
import { initTelegram, telegramHandle } from "./lib/telegram";
import "./styles.css";

initTelegram();

function guestHandle(): string {
  const key = "signal:guest";
  let h = localStorage.getItem(key);
  if (!h) {
    h = telegramHandle() || `misafir${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem(key, h);
  }
  return h;
}

const handle = guestHandle();
void initAnalytics(handle);

function Root() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <GameProvider defaultHandle={handle} now={now}>
      <App now={now} />
    </GameProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
