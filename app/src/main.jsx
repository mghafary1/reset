import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./shell.css";
import "./reset.css";
import "./compass/compass.css";

createRoot(document.getElementById("root")).render(<App />);
