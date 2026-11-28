import type { Lang } from "../i18n/translations";
import { Tilt3D } from "./Tilt3D";

interface PrivacyVault3DProps {
  lang: Lang;
}

export function PrivacyVault3D({ lang }: PrivacyVault3DProps) {
  const isEn = lang === "en";
  return (
    <Tilt3D className="vault-wrap" maxTilt={6} glare={false}>
      <div className="vault-stage" aria-hidden="true">
        <div className="vault-layer vault-layer-1">
          <span className="vault-code">data.db</span>
          <span className="vault-pill">{isEn ? "SQLite" : "Yerel SQLite"}</span>
        </div>
        <div className="vault-layer vault-layer-2">
          <span className="vault-code">Keychain</span>
          <span className="vault-pill">{isEn ? "OS vault" : "Anahtar zinciri"}</span>
        </div>
        <div className="vault-layer vault-layer-3">
          <span className="vault-code">Moodle · STARS · Mail</span>
          <span className="vault-pill">{isEn ? "Read-only" : "Salt okunur"}</span>
        </div>
      </div>
    </Tilt3D>
  );
}
