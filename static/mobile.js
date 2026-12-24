// Shared by the lite interface and the classic friend / event pages.
(() => {
  const native = navigator.userAgent.includes("JiudaApp");
  const canSave = Number(navigator.userAgent.match(/JiudaApp\/([\d.]+)/)?.[1]) >= 2.4;
  const qrSelector = "img.qr, .poster-qr img";
  window.jiudaQrPng = () => {
    const image = document.querySelector(qrSelector);
    if (!image?.naturalWidth) return "";
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    canvas.getContext("2d").drawImage(image, 0, 0);
    return canvas.toDataURL("image/png");
  };

  function saveQr() {
    if (!document.querySelector(qrSelector)?.naturalWidth) {
      window.toast?.("请等待二维码加载完成后再保存");
      return;
    }
    if (canSave) {
      location.assign("/__jiuda_save_qr");
      return;
    }
    const link = document.createElement("a");
    link.href = window.jiudaQrPng();
    if (!link.href.startsWith("data:image/png")) return;
    link.download = "酒搭邀请二维码.png";
    link.click();
  }

  document.addEventListener("click", event => {
    if (event.target.closest("[data-save-qr]")) saveQr();
  });
  // WebView does not supply a browser image context menu.
  let timer;
  function cancel() { clearTimeout(timer); timer = null; }
  document.addEventListener("pointerdown", event => {
    cancel();
    const image = event.target.closest(qrSelector);
    if (!image || !native || !event.isPrimary) return;
    timer = setTimeout(() => {
      timer = null;
      if (image.isConnected) saveQr();
    }, 550);
  });
  for (const type of ["pointerup", "pointercancel", "scroll"]) {
    document.addEventListener(type, cancel, true);
  }
  document.addEventListener("contextmenu", event => {
    if (native && event.target.closest(qrSelector)) {
      event.preventDefault();
      if (timer) {
        cancel();
        saveQr();
      }
    }
  });

  let lastAttempt = 0;
  let manual = false;
  window.jiudaManualCity = () => { manual = true; };
  window.jiudaAutoCity = (city, point) => {
    if (!manual && (city || point)) window.applyDeviceCity?.(city, point);
  };
  window.jiudaRefreshCity = async () => {
    if (document.hidden || Date.now() - lastAttempt < 18000) return;
    lastAttempt = Date.now();
    manual = false;
    if (native) {
      location.assign("/__jiuda_android_location?auto=1");
      return;
    }
    if (!navigator.geolocation) return;
    try {
      const permission = await navigator.permissions?.query({name: "geolocation"});
      if (permission?.state === "denied") return;
    } catch { /* Some browsers only implement getCurrentPosition. */ }
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (!manual) window.applyDeviceCity?.(null, coords);
    }, () => {}, {timeout: 10000, maximumAge: 0});
  };
})();
