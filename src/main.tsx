import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
// Import pre-compiled Bootstrap CSS to avoid Sass deprecation warnings from Bootstrap SCSS
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/main.scss'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)


// import { StrictMode } from "react";
// import { createRoot } from "react-dom/client";
// import App from "./App.tsx";

// // Bootstrap CSS
// import "bootstrap/dist/css/bootstrap.min.css";
// import "./styles/main.scss";

// // ✅ EmailJS init
// import emailjs from "@emailjs/browser";

// // 🔑 EmailJS Public Key (Dashboard → Account → General)
// // emailjs.init("iDIixGPYkDCN0JAUS");
// emailjs.init(import.meta.env.VITE_EMAILJS_PUBLIC_KEY);



// createRoot(document.getElementById("root")!).render(
//   <StrictMode>
//     <App />
//   </StrictMode>
// );
