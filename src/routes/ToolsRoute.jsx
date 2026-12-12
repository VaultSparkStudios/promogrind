import React, { useState } from "react";
import { Link } from "react-router-dom";
import { AppFooter } from "../app/AppChrome.jsx";
import { appRoutePath, PUBLIC_TOOLS } from "../app/appRoutes.js";
import { K, font } from "../lib/shared.js";
import "./tools.css";

const categories = ["All tools", "Promo", "Arbitrage", "Value & EV", "Advanced"];
const featured = {
  "bonus-bet": "Compare the cash outcomes of converting a bonus bet.",
  "profit-boost": "Check the effect of a boost, its cap, and both modeled outcomes.",
  "first-bet": "Model a first-bet offer before you commit cash.",
};

export default function ToolsRoute({ missing, signedIn, darkMode, toggleTheme }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(categories[0]);
  const needle = query.trim().toLowerCase();
  const tools = PUBLIC_TOOLS.filter((tool) => (category === categories[0] || tool.category === category)
    && `${tool.name} ${tool.slug} ${tool.category} ${featured[tool.slug] || ""}`.toLowerCase().includes(needle));

  return <div className="tool-directory" style={{ "--page": K.bg, "--panel": K.s1, "--border": K.bd, "--text": K.tx, "--muted": K.dm, "--accent": K.gn, fontFamily: font }}>
    <nav className="tool-directory__nav" aria-label="Main navigation">
      <Link to="/" className="tool-directory__brand">PromoGrind</Link>
      <div><Link to="/workspace">Workspace</Link><Link to={signedIn ? "/account" : "/tools?auth=signin"}>{signedIn ? "Account" : "Sign in"}</Link><button type="button" onClick={toggleTheme}>{darkMode ? "Light theme" : "Dark theme"}</button></div>
    </nav>
    <main className="tool-directory__main">
      <h1>{missing ? "Page unavailable" : "Calculator tools"}</h1>
      <p>{missing ? "Check the address or choose a calculator below." : "Model an offer, compare prices, or check a hedge. Every calculator is free to use without an account."}</p>
      <section aria-label="Find a calculator">
        <label htmlFor="directory-query">Search calculators</label>
        <input id="directory-query" value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search for odds, hedges, or a promo…" />
        <div className="tool-directory__filters" aria-label="Calculator categories">
          {categories.map((name) => <button key={name} type="button" aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>)}
        </div>
        <p role="status">{tools.length === 0 ? "No calculators match your search." : `${tools.length} ${tools.length === 1 ? "calculator" : "calculators"}`}</p>
        <ul className="tool-directory__results">
          {tools.map((tool) => <li key={tool.slug}><Link to={appRoutePath(tool.slug)}>
            <span className="tool-directory__category">{tool.category}</span>
            <strong>{tool.name}</strong>
            {featured[tool.slug] && <span>{featured[tool.slug]}</span>}
          </Link></li>)}
        </ul>
      </section>
    </main>
    <AppFooter />
  </div>;
}
