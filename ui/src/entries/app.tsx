import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "../app/App";
import { Api, apiInfo } from "../httpBridge";
import "../style.css";
import "../app/app.css";

const root = createRoot(document.getElementById("root")!);
apiInfo().then(
  (info) => root.render(<StrictMode><App api={new Api(info)} /></StrictMode>),
  (err: unknown) => root.render(<p className="error">Çekirdek başlatılamadı: {String(err)}</p>),
);
