import React from "react";
import { useNavigate } from "react-router-dom";
import { K } from "../lib/shared.js";
import { Tl } from "../ui.jsx";
import PromoIntakePanel from "../components/PromoIntakePanel.jsx";
import { appRoutePath } from "../app/appRoutes.js";

export default function PromoIntakeRoute() {
  const navigate = useNavigate();
  const openCalculator = (slug, params) => {
    if (!slug) return;
    try {
      const tool = { "deposit-match-calculator": "deposit-match", "same-game-parlay": "sgp-estimator" }[slug] ?? slug;
      navigate({ pathname: appRoutePath(tool), search: params.size ? `?${params}` : "" });
    } catch {}
  };
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div>
        <Tl t="Promo Intake" />
        <PromoIntakePanel onOpenCalculator={openCalculator} />
      </div>
    </div>
  );
}
