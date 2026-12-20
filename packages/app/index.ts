// Polyfill crypto.randomUUID for React Native before any other imports
import { polyfillCrypto } from "./src/polyfills/crypto";
polyfillCrypto();

// Polyfill screen.orientation for WebKitGTK desktop runtimes that lack the API.
import { polyfillScreenOrientation } from "./src/polyfills/screen-orientation";
polyfillScreenOrientation();

// Configure Unistyles before Expo Router pulls in any components using StyleSheet.
import "./src/styles/unistyles";

import Head from "expo-router/head";
import { ExpoRoot } from "expo-router/build/ExpoRoot";
import { renderRootComponent } from "expo-router/build/renderRootComponent";
import React from "react";

const ctx = require.context(
  "./src/app",
  true,
  /^(?:\.\/)(?!(?:(?:(?:.*\+api)|(?:\+html)|(?:\+middleware)))\.[tj]sx?$).*(?:\.android|\.native)?\.[tj]sx?$/,
  "sync",
);

function App() {
  return React.createElement(
    Head.Provider,
    null,
    React.createElement(ExpoRoot, { context: ctx }),
  );
}

renderRootComponent(App);
