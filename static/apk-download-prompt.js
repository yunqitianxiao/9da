(() => {
  const promptKey = "jiuda_apk_prompt_2_4";
  let prompted = false;

  function canDownload() {
    const ua = navigator.userAgent;
    return /Android/i.test(ua)
      && !ua.includes("JiudaApp")
      && !navigator.standalone
      && !window.matchMedia("(display-mode: standalone)").matches;
  }

  function shouldPrompt() {
    if (prompted || !canDownload()) return false;
    prompted = true;
    try {
      if (sessionStorage.getItem(promptKey)) return false;
      sessionStorage.setItem(promptKey, "1");
    } catch {
      // Browsers that disable storage still show the dialog only once per page load.
    }
    return true;
  }

  window.JiudaApkDownload = { canDownload, shouldPrompt };
})();
