import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
// Antes do App: os CSS Modules dos componentes entram depois dos estilos
// globais e ganham deles no empate, como as regras faziam quando ficavam no
// fim de index.css.
import "./index.css";
import App from "./App.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
