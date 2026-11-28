import type { SiteCopy } from "../i18n/translations";
import { REPO_URL } from "../hooks/useLatestRelease";

interface FooterProps {
  copy: SiteCopy["footer"];
}

export function Footer({ copy }: FooterProps) {
  return (
    <footer>
      <div className="wrap">
        <p>{copy.disclaimer}</p>
        <p>
          <a href={REPO_URL}>GitHub</a> ·{" "}
          <a href={`${REPO_URL}/releases`}>{copy.releases}</a> ·{" "}
          <a href={`${REPO_URL}/issues`}>{copy.issues}</a>
        </p>
      </div>
    </footer>
  );
}
