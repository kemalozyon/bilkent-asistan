// Upgrades the #iletisim form (components/Contact.tsx) from a plain POST to fetch + inline status.
// Also shows the result of a no-JS submit, which comes back as ?contact=sent|error.

export function initContact() {
  const form = document.querySelector<HTMLFormElement>("[data-contact-form]");
  if (!form) return;
  const status = form.querySelector<HTMLElement>("[data-contact-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
  const stamp = form.querySelector<HTMLInputElement>("[data-contact-t]");
  if (stamp) stamp.value = String(Date.now());

  const show = (msg: string | undefined, tone: "ok" | "err" | "busy") => {
    if (!status || !msg) return;
    status.textContent = msg;
    status.dataset.tone = tone;
  };

  const flag = new URLSearchParams(location.search).get("contact");
  if (flag === "sent") show(form.dataset.msgOk, "ok");
  if (flag === "error") show(form.dataset.msgErr, "err");
  if (flag === "rate") show(form.dataset.msgRate, "err");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries());
    if (button) button.disabled = true;
    show(form.dataset.msgSending, "busy");
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.status === 429) {
        show(form.dataset.msgRate, "err");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      if (stamp) stamp.value = String(Date.now());
      show(form.dataset.msgOk, "ok");
    } catch {
      show(form.dataset.msgErr, "err");
    } finally {
      if (button) button.disabled = false;
    }
  });
}
