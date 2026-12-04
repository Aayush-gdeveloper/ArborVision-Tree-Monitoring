import { useEffect, useState } from "react";

import Splash from "./pages/Splash/Splash";
import Login from "./pages/Auth/Login";
import About from "./pages/About/About";
import Support from "./pages/Support/Support";
import ApiTest from "./components/ApiTest";

import ControlRoomLayout from "./components/layout/ControlRoomLayout";

import "./styles/global.css";

type AppScreen =
  | "splash"
  | "login"
  | "about"
  | "control"
  | "dashboard"
  | "tracking"
  | "database"
  | "alerts"
  | "environment"
  | "connections"
  | "support";

function App() {
  const [screen, setScreen] =
  useState<AppScreen>("splash");

  /*
   * ----------------------------------------------------
   * SPLASH SCREEN
   * ----------------------------------------------------
   */

  useEffect(() => {
    if (screen !== "splash") return;

    const timer = setTimeout(() => {
      setScreen("login");
    }, 4200);

    return () => clearTimeout(timer);
  }, [screen]);

  /*
   * ----------------------------------------------------
   * STEP 1 — SPLASH
   * ----------------------------------------------------
   */

  if (screen === "splash") {
    return <Splash />;
  }

  /*
   * ----------------------------------------------------
   * STEP 2 — GOVERNMENT AUTHENTICATION
   * ----------------------------------------------------
   */

  if (screen === "login") {
    return (
      <Login
        onLogin={() => {
          setScreen("about");
        }}
      />
    );
  }

  /*
   * ----------------------------------------------------
   * STEP 3 — SYSTEM OVERVIEW
   * ----------------------------------------------------
   */

  if (screen === "about") {
    return (
      <About
        onEnterControlCenter={() => {
          setScreen("control");
        }}
      />
    );
  }

  /*
   * ----------------------------------------------------
   * STEP 4 — ARBORVISION CONTROL CENTER
   * ----------------------------------------------------
   */

  if (screen === "control") {
    return <ControlRoomLayout />;
  }

  /*
   * ----------------------------------------------------
   * SUPPORT
   * ----------------------------------------------------
   */

  if (screen === "support") {
    return <Support />;
  }

  /*
   * ----------------------------------------------------
   * TEMPORARY API TEST
   * ----------------------------------------------------
   *
   * This is only for testing the FastAPI connection.
   * We will remove it after the API connection is verified.
   */

  if (screen === "dashboard") {
    return <ApiTest />;
  }

  /*
   * ----------------------------------------------------
   * FALLBACK
   * ----------------------------------------------------
   */

  return null;
}

export default App;
