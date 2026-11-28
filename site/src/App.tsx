import { useState } from "react";
import { COPY } from "./i18n/translations";
import { useLang } from "./hooks/useLang";
import { useTheme } from "./hooks/useTheme";
import { useLatestRelease } from "./hooks/useLatestRelease";
import { useScrollState } from "./hooks/useScrollState";
import { Header } from "./components/Header";
import { Hero } from "./components/Hero";
import { Features } from "./components/Features";
import { Privacy } from "./components/Privacy";
import { Install } from "./components/Install";
import type { InstallTab } from "./components/Install";
import { Faq } from "./components/Faq";
import { Footer } from "./components/Footer";

export function App() {
  const { lang, toggleLang } = useLang();
  const { isDark, toggleTheme } = useTheme();
  const { recOs, osLabel, getDownloadUrl, heroHref } = useLatestRelease();
  const { progress, activeSection } = useScrollState();
  const [installTab, setInstallTab] = useState<InstallTab>("app");

  const copy = COPY[lang];

  return (
    <>
      <Header
        copy={copy.nav}
        lang={lang}
        isDark={isDark}
        progress={progress}
        activeSection={activeSection}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
      />
      <main>
        <Hero
          isDark={isDark}
          heroCopy={copy.hero}
          mockCopy={copy.mock}
          osLabel={osLabel}
          heroHref={heroHref}
          onSelectClaudeTab={() => setInstallTab("claude")}
        />
        <Features copy={copy.features} />
        <Privacy lang={lang} copy={copy.privacy} />
        <Install
          copy={copy.install}
          activeTab={installTab}
          onSelectTab={setInstallTab}
          recOs={recOs}
          getDownloadUrl={getDownloadUrl}
        />
        <Faq copy={copy.faq} />
      </main>
      <Footer copy={copy.footer} />
    </>
  );
}
